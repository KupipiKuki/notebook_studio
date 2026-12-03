# Notebook Studio — Phase 2 P2-B independent auditor decision (N01 JavaScript execution isolation, Gate G2)

Auditor: independent (spawned reviewer; not the coder, not QA/QC). Date: 2026-12-02.
Branch `wp/phase1`, frozen candidate HEAD `7ff5e002d5985c69835b8124b02b12be1d9c4830`
(f16e4c4 + QA's report append). App blob at HEAD: `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`
(**required value; independently re-derived**), byte-identical from `c6b1936` through HEAD
(`git diff c6b1936..HEAD -- scripts/` empty — verified). `origin/wp/phase1` remains `3b4359f` —
every Phase 2 commit is local/unpushed.
Binding spec: `docs/remediation/Notebook_Studio_Phase2B_Handoff.md` §1–§13 + §14 addendum.
Governing plan: `notebook_studio_remediation_plan.md` §5 (Phase 2 / G2) and §12 — verified
byte-unmodified across the chain (blob `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` at
`36865c9` and HEAD; rollback fixture `d0dddc013c760e3047907d3c7948cede9be85a5a` unchanged).
Prior decision: P2-A **APPROVE (P2-A only; G2 not declared)** — `docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md`
(amendment §12). This document combines P2-A + P2-B into the G2 decision. QA reports re-checked,
not trusted: `docs/audit/Notebook_Studio_Phase2B_QAQC.md` (§§1–15.1, QA-P2B-01…09).
Chain reviewed: `c971427` → `1eefb88` → `bf4753c` → `6df165b` → `99188ce` → `c6b1936` →
`23733c9` → `37ea234` → `d10cc17` → `f16e4c4` → `7ff5e00` (docs/audits interleaved; app changed
only at `1eefb88`, `bf4753c`, `c6b1936`).

---

## 1. DECISIONS

### P2-B (N01): **APPROVE WITH FINDINGS**

JavaScript execution is isolated from the host and clearly user-authorized. Independently re-derived
from the application source (full read of the runner machinery), from runtime evidence the coder and
QA did not produce (my own 6 probe families, both browsers, both origins), from the required
negative controls (exact re-derivation), and from my own mutation tests of the static guard. No
boundary defect was found. The message API is narrow; console/output capture is byte-identical to
legacy; the `nbVars` compatibility change is real, bounded, and documented per plan §12; the
disclosed residuals are accurate as written after the QA-P2B-08 wording correction. **Six findings
(AUD-P2B-01…06; two Low, four Informational; §5) are recorded — none reopens a boundary, none
blocks G2.** No P2-A boundary regressed.

### Gate G2: **DECLARE** (scoped to the committed matrix: Chromium 159 + Firefox 159, `file://` + loopback HTTP)

Every G2 clause (§2.1) is satisfied by evidence I re-derived myself in addition to the committed
matrix (382/382) and the approved P2-A chain. Blocked/unverified items (§9) remain non-gate-blocking
for the reasons given there — on which I independently agree with the prior decisions — and are
carried forward explicitly. **Blocked ≠ passed**: nothing in this declaration depends on an unrun
test.

---

## 2. Basis

### 2.1 G2 clause-by-clause (plan §5 verbatim clauses)

| G2 clause | Verdict | Independent evidence (this audit) |
| --- | --- | --- |
| *"hostile fixtures cannot execute in trusted host page through passive render/reopen"* | **MET** | P2-A approved and **not regressed**: app diff `36865c9..HEAD` touches no renderer/storage/export token (grep for `np_notebook_state|gemini_studio|schemaVersion|toPersistedCell|outputModel|localStorage|indexedDB|document.cookie` on diff lines → **0 hits**); P2-A specs 82/82, full matrix 382/382 on this machine. P2-B adds the active-execution surface: S3-10 (import + Studio-Bus transfer never auto-run) green 4/4 and my probes confirm no cell runs without a click; `runCell` call sites are exactly the run button, Shift/Ctrl/Alt-Enter, and `btnRunAll` (grep, lines 2832–3752). |
| *"deliberate JS execution is clearly user-authorized and isolated"* | **MET** | Isolation: §2.2–2.6 below (opaque origin, zero egress on 14 mechanisms vs my own harness, host data unreachable, fail-closed on every crash path I could construct). Authorization: badge + isolated-run tooltip on JS cells (runtime-verified all 4 combos), language-change sync without rebuild (verified live), no confirmation modal (documented design decision, handoff §5.3 / trust model §2), and **no passive path ever executes a cell** (S3-10 + my probes). |
| *"CSS stays inside preview"* | **MET (P2-A, unchanged)** | `buildCssPreviewFrame`/`executeCss` byte-unchanged (diff hunks exclude them); `allow-same-origin` appears **zero** times in the whole app (my grep — not even comments); S2-01…S2-12 green inside 82/82 and 382/382. |
| *"safe output and safe export retain expected appearance"* | **MET** | P2-A closed AUD-P2A-01 before this batch (amendment §12.2). P2-B adds only the badge rule/header/token UI; renderer/export builders byte-identical (0 hunk overlap). My export scans (4 formats × 2 browsers): static, no `<script>`, no `<iframe>`, no `on*=`, no runner trace, `.ipynb` outputs empty; live JS output renders into the standalone HTML as **escaped static text** (P2-A contract, verified in the exported bytes) and disappears from storage on reload. |
| *"No security guarantee is declared until runtime validation."* | **SATISFIED** | Runtime validation performed and re-performed here: committed matrix (my runs, §4), both required negative controls (exact re-derivation, §3), and independent adversarial probes on both browsers × both origins (§2.6). |

### 2.2 No host-realm execution path (re-derived from source, not S3-12)

Whole-app greps by me: `Function\s*\(` → **1 hit**, app line 3352, inside the `buildJsRunnerSrcdoc`
bootstrap string literal (the sandbox's own permitted `new Function`, CSP-authorized via
`script-src 'unsafe-eval'` — it creates a function in the **runner realm only**); `eval(` → **0**;
string-form `setTimeout('…')`/`setInterval('…')` → **0**; `executeJavaScript` (3651) contains exactly
one `runInJsSandbox` call and no evaluation; `runCell` calls `executeJavaScript` once (3061).
My mutation battery (§3/M) confirms a host-realm `new Function(`, `eval(`, or CSP-weakening inserted
into the host code path is caught by the strengthened S3-12.

### 2.3 Host `window.nbVars` gone; snapshot-only inspector

`nbVars` in the app: 6 hits — 4 inside the bootstrap string (3260/3287/3352/3355), 2 comments
(3215/4030). The legacy idioms (`window.nbVars = window.nbVars || {}`, live `Object.keys(window.nbVars)`
inspector, `runner(customConsole, window.nbVars)`) were confirmed present in the byte-exact
`36865c9` app (lines 3202/3568/3602–3613 of that file) and are gone now.
`updateVariableInspector` (4053) reads only `jsVarSnapshot` — an array of plain strings produced by
`sanitizeJsVarRows` (typeof-checked, sliced to 200, `lang:'js'` fixed) — and renders with
`textContent`. Runtime (my probe-g): `Object.keys(window)` matching `/nbVars|jsRunner|jsVar|sandbox/i`
= **`[]`**, and `window.nbVars/jsRunnerPort/jsRunnerFrame/jsVarSnapshot` all `undefined`, both
browsers. The inspector can therefore never hold or read a live sandbox/host object.

### 2.4 Frame and CSP construction (source + runtime attribute reads)

Exactly one `iframe[data-nb-js-runner="1"]`: `sandbox="allow-scripts"` (the value — no
`allow-same-origin` anywhere in the app, 0 occurrences), `aria-hidden="true"`, `tabIndex=-1`,
`referrerpolicy="no-referrer"`, offscreen `left:-10000px` 1×1 px, `parentElement === document.body`,
no class → invisible to `iframe.html-preview-frame` (the app's only iframe selector, 3996) and to the
resize handler (source+type+bounds re-verified; the handler cannot match the runner frame).
`srcdoc` is static — `buildJsRunnerSrcdoc()` interpolates only the CSP meta constant and the bootstrap
literal; **no user content can reach it** (the function takes no arguments). CSP meta verbatim:
`default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'`. My runtime attribute reads match on
all four browser×origin combos.

### 2.5 Handshake, protocol bounds, fail-closed paths (source read + probes)

- `hello` accepted only when `e.source === jsRunnerFrame.contentWindow` (3463), listener removed
  on the first accepted hello (3465) → single-use; a forged `hello` from an HTML preview or from the
  host page itself is ignored (committed S3-08, plus my probe-a from **both** sources: 0 error-log
  rows, no output corruption, one frame, real run afterwards unaffected).
- Port adopted **before any user code exists** (`adopt()` binds `post = port.postMessage.bind(port)`
  on `init`, which is sent only in response to the validated hello; the single run message can only
  arrive afterwards). The port2 object never surfaces on the sandbox `window`, so cell code cannot
  observe run ids or forge on the private channel; the window channel carries only the fixed
  hello/init.
- `ready` resolves boot; a 10 s timer rejects with `JavaScript sandbox failed to start (isolated
  execution unavailable)`; `ensureJsRunner` is memoized and **never retried** after rejection →
  every later run keeps failing closed with the same error (verified via S3-09 and my own
  rejections; no host fallback exists to fall back to).
- Every no-answer path settles the run: `post` throw → pending deleted + rejected `…is unavailable`
  (3619–3622); closed port only via `markJsRunnerDead`, which rejects **all** pending runs (3409);
  detached frame → `isConnected` check (3611); navigated/reloaded frame → load counter
  (3443–3446) → `JavaScript sandbox was terminated; reload the page`, sticky, no recreate, no second
  frame (my probes: `location.reload()`, `about:blank`, and committing self-navigation all produce
  the dead state + error-log row; frame count stays exactly 1).
- The one documented pending-forever vector is a **host-side** detach mid-run (QA-P2B-07) — not
  reachable from cell code (opaque origin; my probe: `parent.document.querySelector(...).remove()` →
  `SecurityError`; `window.frameElement === null`) — and a cell patching its **own** realm's
  `Promise.prototype.then` hangs only its own run until reload (my probe-e, 8/8: host responsive,
  no host fallback, later JS runs also fail closed, reload restores) — disclosed under handoff §7
  item 9 / trust model §4; see finding AUD-P2B-04 on wording granularity.
- Result/vars bounds are enforced **independently on both sides**: frame caps (2000 logs / 200,000
  chars, 100,000 result, 10,000 error, 500/64,000/200 vars) and host re-validation with the same
  caps (`validateJsResult` 3564–3603, `sanitizeJsVarRows` 3541–3561) — a hostile realm cannot skip
  the host pass. Malformed shape for a **pending** id rejects exactly that run with
  `JavaScript sandbox returned an invalid result` (3535) without throwing out of the handler;
  duplicate/stale ids are ignored (entry deleted on first response). My flood/fault probes (2000
  distinct floating errors, forged result/vars/runtime-error/init/ready messages, guessed ids) kept
  the error log at its 50-row cap (`MAX_LOG_ENTRIES`, 1451) with identical-message merging and left
  the app responsive and uncorrupted.
- Trust cue: `sandboxed` badge + `Run Cell in isolated sandbox (Shift+Enter)` tooltip only on
  `language === 'javascript'`; `langSelect.onchange` adds/removes both without a rebuild (verified
  live JS→Python→JS on all four combos, cell count unchanged).

### 2.6 `nbVars`, persistence, and my adversarial probes

Sandbox-owned `window.nbVars` persists across cells and notebooks in the session (my counter cells:
1→2→…; function/object by-reference behavior via S3-06), resets on reload (probe: counter back to 1),
never reaches storage or exports: a runtime-generated marker held **only** in `nbVars` appears in
neither `np_notebook_state` nor the recovery key nor any of the four export formats (probe-d4,
10/10, both browsers; the marker string never appears in the cell source by construction). An
`Out:`-printed value does appear in the standalone HTML export as an **escaped static output line**
— the P2-A export contract, verified byte-level and not an nbVars channel. The runner frame never
appears in any export (no `nb-js-runner`/`<iframe>` in exported bytes).

My own probes (fresh contexts, synthetic storage, own egress harness with an **upgrade** recorder so
WebSocket attempts are counted, zero-error monitors): realm reach (13 vectors) → all `SecurityError`;
cookie/`window.name`/storage isolation ✔; 14 network mechanisms → **0 hits on my harness** (fetch
http + `file://`, XHR, WebSocket incl. upgrade, EventSource, beacon, image, `import()`, `<script src>`,
worker, sub-iframe, top/parent navigation writes); prototype/JSON pollution inside the sandbox leaves
host `JSON.stringify`/prototypes untouched and later runs format correctly (bootstrap captured
references); forged window messages from the host page **and** from the realm are inert; self-delete of
the runner frame is blocked; modals/popups/top-navigation never surface (dialog listener silent).
Prototype-pollination edge honesty check: the bootstrap's `previewOf`/`finish` coerce via
`safeString` — a benign, more robust deviation from the handoff's literal `_String(v)` (which would
itself throw on a hostile `toString` and abort the snapshot); it cannot affect the host.

### 2.7 Negative controls and prior-decision non-regression

§3 tables. P2-A boundaries re-tested green (82/82; `36865c9` classification unchanged at 54/12 with
exactly S3-05/S3-11/S3-17 pre-green). AUD-P2A-05 (Markdown trusted a host-realm reachable while JS
cells ran in the host) is **closed in substance** by P2-B: no cell realm can reach the host
`DOMPurify` global anymore (opaque origin; proven). The remaining DOMPurify trust is the CDN artifact
(SRI absent) — unchanged, out of G2's clauses.

---

## 3. Negative / mutation control table (auditor-re-run, this machine)

| Control | Command | Expected | Auditor result |
| --- | --- | --- | --- |
| Extraction A | `cmd /c git show 36865c9:scripts/notebook-studio.html > %TEMP%…` | byte-exact | `git hash-object` = `70c1af89a2164a1ae6ea693cbfdf07a02c301481` = `git rev-parse 36865c9:…` ✔; 165,562 B |
| **Control A** | `NB_APP_PATH=<36865c9> npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --reporter=list` | **54 failed / 12 passed**; pre-green **S3-05, S3-11, S3-17 only**; S3-16 fails fast/non-destructively; banner visible; zero suite boot timeouts; app not destroyed | **54 failed / 12 passed (66 run, 1.6 min)**. Failing rows exactly S3-01/02/03/04/06/07/08/09/10/13/14/15/16 ×4 + S3-12 ×1/browser; passing exactly S3-05/11/17 ×4. `TimeoutError`/`Test timeout of` occurrences: **0**; all 54 failures are `expect(received)` assertion failures. S3-16 fails at ~1.3–1.6 s with `Expected substring: "JavaScript sandbox was terminated; reload the page" / Received string: "Out: HOST-REALM"` (the `parent === window` guard; host never navigated). S3-09 fails on the **host-fallback symptom** itself (`Received: "Out: RAN"`). Banner `NB_APP_PATH override ACTIVE` printed (59 lines). ✔ classification identical to record §7 / QA §14.7 |
| Extraction B | `git show 1eefb88:…` | byte-exact | hash `42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58` = `git rev-parse 1eefb88:…` ✔; 186,501 B |
| **Control B** | `NB_APP_PATH=<1eefb88> … -g "S3-05"` | **4 failed**, cell 6 hang, 60 s poll, no suite hang | **4 failed / 0 passed** — every failure at `spec.js:428` (cell index 5), `Expected: not "[*]"`, `Timeout 60000ms exceeded while waiting on the predicate`, `at waitPromptLeaveRunning (spec.js:66:73)`; wall 66.6 s ⇒ the hang defect is reproduced and poll-bounded, **not** a suite hang ✔ |
| Control C (identity) | `git diff c6b1936..HEAD -- scripts/`; blob | empty; `df4aeb87…` | **empty**; blob = HEAD blob = working-tree `git hash-object` = `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` ✔ |
| **M** (mutation, my own) | 3 mutants inserted into **copies in %TEMP%** before `async function executeJavaScript`; run `S3-12` with `NB_APP_PATH` | each caught | **A** host-realm `new Function(` → **CAUGHT** (`expect(nfIndices.length).toBe(1)`); **C** host-realm `eval(` → **CAUGHT**; **D** CSP `default-src 'none'` → `default-src *` → **CAUGHT** (complete-policy-string assertion). **B bare `Function('return 1')()` → NOT caught** — the guard tests only the `new Function(`/`eval(`/string-timer forms ⇒ finding AUD-P2B-02. Repo app blob re-verified `df4aeb87…` afterwards — the repository was never mutated |

---

## 4. Independent run log (exact counts; Node v24.20.0, Playwright/@playwright/test 1.65.1, Chromium 159.0.8154.6, Firefox 159.0, Windows 11 x64, warm CDN)

| # | Command | Result |
| --- | --- | --- |
| A | `phase2b-js-isolation.spec.js --project=chromium --project=firefox` | **66 passed / 0 failed** — chromium 33 (16 `@file` + 16 `@http` + S3-12), firefox 33 (same split). 27.3 s |
| B | `phase2-security.spec.js phase2-qa-strengthening.spec.js` (both projects) | **82 passed / 0 failed** — 41/browser (security 27 + strengthening 14). 32.8 s |
| C | full matrix `--project=chromium --project=firefox` | **382 passed / 0 failed** — 191/browser, split: phase1-import 26, phase1-persistence 90, phase1-rollback 1, phase2-security 27, phase2-qa-strengthening 14, phase2b 33. 2.0 m. **Zero** timeout/noise lines |
| D | `phase1-rollback.spec.js` (both projects) | **2 passed / 0 failed** |
| E | `--list` | **382 tests in 6 files** ✔ |
| F | `node tests/check-inline-syntax.mjs` / `node --check …` | **OK — inline script 1: OK (149,248 chars)** / exit 0 ✔ |
| G | stability `phase2b… --repeat-each=5` **attempt 1** | **329 passed / 1 failed** — `[firefox] S3-11 @file`; **wait-only**: first poll received `"[ ]"` (pre-click state) after 60 s; 0 value mismatches |
| H | stability **attempt 2** (default parallelism, later contended with my probe batch — flagged) | **320 passed / 10 failed** — all firefox: 7 × `waitForApp` 60 s boot-selector timeouts, 1 × S3-11 prompt-poll `[ ]` (8 wait-only) + **2 × `trackErrors().expectNone()` tripping on Firefox browser network noise** (`"Cross-Origin Request Blocked"`, `"downloadable font: download failed (Inter/JetBrains Mono)"` from stalled CDN) on S3-01/S3-11 rows whose isolation assertions had already passed; **0 value mismatches** |
| I | `S3-11 --project=firefox --repeat-each=5` (isolated) | **9 passed / 1 failed** — wait-only again (`[ ]` at 60 s) — the flake class reproduces at low load, confirming it is a dispatch-starvation/console-noise sensitivity, not a load-only artifact |
| J | stability **attempt 3** (clean, sole job) | **330 passed / 0 failed** ✔ (matches record §6 / QA §14.7) |
| K | Controls A/B + mutation battery | §3 — as expected |
| L | My probe batteries (probe-a/b/c/d/e/g — fresh contexts, my harness) | probe-a **146/148** (both misses = the browser's *block-notice* console lines my extra mechanisms produce on Firefox; enforcement checks themselves all pass), probe-b **65/70** (5 misses = my own over-strict sub-checks — a `console.log` of a `toJSON→undefined` object renders an empty join element **exactly as legacy** (`[].map(formatJsArg).join(' ')` stringifies `undefined` → `''`; hand-verified against the `36865c9` code path), and identical-message flood **merges to 1 row** — a stronger bound than assumed), probe-c **26/26**, probe-d4 **10/10**, probe-e **8/8**, probe-g 0 leaks |
| M | **WebKit 27.2 supplementary run** (auditor config in %TEMP%, repo config untouched) | **30 passed / 3 failed** — ALL isolation/boundary rows green (S3-01…S3-15, S3-16@file); failures are fidelity-only, outside the committed matrix: S3-17×2 (WebKit reports a sandbox-document floating `throw` as `"Script error."` — rejections keep the prefix) and S3-16@http (**WebKit does not honor the `referrerpolicy` attribute for a sandboxed frame's self-navigation** — the navigation hit carried the app URL as Referer). Recorded as AUD-P2B-05; the docs' "no claims outside the committed matrix" disclaimer holds and is *vindicated* by this run |

**Failure-class analysis (A–J, never converted to passes).** The P2-A/QA-documented boot-budget class
(CDN stall under ≥10-worker parallel load, already proven identical on unchanged Phase 1 code by QA
§5/§8 — 440/450) fully covers G/H/I: every miss is a **wait** (`waitForApp` selector, or prompt
still `[ ]` = click handler not yet dispatched) or **browser console noise from the stalled CDN**;
not one boundary assertion mismatched on any attempt. **Could the 30→60 s widening mask a real
boot/run regression?** Measured on this machine: full boot 0.78–1.76 s (probe-d2/d3, both browsers);
per-run click→done ≤ ~300 ms outside load (matches QA's 459/525 ms boot medians, ≤250 ms runs); the
60 s budgets are 30–60× the observed worst case, and rows still failed at 60 s under CDN stall — so
the widening did not hide the flake either. A hypothetical 30–60 s boot/run regression would be a
pure availability defect (no timeout exists by design, handoff §2 non-goal, Phase 3 item) and every
security assertion downstream is exact-value. Verdict: **acceptable, honest, disclosed** — with the
new expectation that the sub-classes at H/I be recorded (§5, AUD-P2B-03).

---

## 5. Findings (AUD-P2B-*)

### AUD-P2B-01 — Trust model carries two stale status strings at the frozen HEAD (Low, documentation; underclaim, not overclaim)
`docs/security/Notebook_Studio_Trust_Model.md` line 3 still reads "Status: **P2-B implemented,
pending QA/audit**" (QA has since issued PASS — commits `23733c9`/`d10cc17`/`7ff5e00`) and lines
8–9 describe the P2-B coverage as "`tests/phase2b-js-isolation.spec.js` (S3-01..S3-12)" while the
committed spec has 17 rows (S3-01…S3-17, 66 tests). Every substantive security statement in the
document was verified accurate (§2). Fix at G2 closure (one line + one range).

### AUD-P2B-02 — S3-12 does not ban the bare `Function(...)` constructor form (Low, test hardening; no current exposure)
My mutant B (`return Function('return 1')();` inserted in a host path) passes the strengthened
static guard; it checks `new Function(` indices, `eval(`, string-form timers and the CSP string.
Today the app contains exactly one `Function\s*\(` occurrence (line 3352, the sandbox bootstrap) —
verified by my own grep — and a host-realm fallback in any *behavioral* form is caught by the
runtime rows (my S3-09 control leg shows the host-realm execution symptom — `Out: RAN` — fails the
row). Remediation (test-only, one assertion): add `expect(src.match(/(?<!new )\bFunction\s*\(/g))`
-style call-form screening or assert the `Function(` occurrences equal the `new Function(` ones.

### AUD-P2B-03 — Stability ×5 evidence remains load-sensitive, and one flake sub-class is not yet recorded (Informational, evidence/harness)
The record §6 table's "330/330" reproduces only on a clean, sole-job run (my attempt 3 = 330/330;
attempts 1–2 = 329/330 and 320/330; S3-11 also slipped 1/10 in an isolated repeat). Sub-class not
mentioned in record §6.1 / QA §14.7: under a CDN stall, `trackErrors().expectNone()` fires on
**Firefox browser network-noise strings** ("Cross-Origin Request Blocked", "downloadable font:
download failed") — the substring allowlists intentionally do not cover them (QA-P2A-07 discipline).
All such misses occurred **after** the rows' isolation assertions had passed; zero value mismatches
anywhere. Recommendation (no assertion change): record the sub-class beside QA-P2B-05 and/or add a
CDN-health preflight to the stability recipe. Non-blocking; the committed single-pass matrix (382/382)
and the spec runs are clean on this machine.

### AUD-P2B-04 — two distinct "run pending until reload" vectors; the record names only one (Informational, documentation precision)
QA-P2B-07 (record §9, trust model §4) documents the host-side mid-run detach. My probe-e proves a
second, cell-reachable vector inside the already-disclosed realm-interference residual (handoff §7
item 9): a cell patching `Promise.prototype.then` prevents **its own** `finish` from posting, so
that run — and later runs, since the realm stays broken — keep prompts at `[*]` until reload. Blast
radius verified bounded: host responsive, no host fallback, other cell languages work, reload
restores. The generic §7.9 wording covers it truthfully, but one clause naming the prompt-stuck
manifestation (distinct from the host-detach row) would make the residual register complete.

### AUD-P2B-05 — WebKit 27.2 (supplementary, outside the committed matrix): `referrerpolicy` not honored for sandbox self-navigation; floating-error text degraded (Informational, future-browser prerequisite)
My supplementary run (§4 M) is green on every isolation boundary but shows the app-URL Referer
leaking on the S3-16 navigation and `"Script error."` replacing the floating `throw` message. The
docs claim coverage only for Chromium+Firefox ("No claim is made about browsers or origins outside
the committed Chromium + Firefox matrix", trust model §4) — so this contradicts nothing; it is the
concrete price list for any future WebKit support (needs a navigation-interception or blob-runner
mitigation and an S3-17 expectation split).

### AUD-P2B-06 — QA report §15.1 heading duplicated (Informational, cosmetic)
The `f16e4c4` append is titled "15.1 QA-P2B-09 closed" while "15.1 Verdict" exists earlier (§15).
Renumber on next touch; no content issue.

**QA finding status — independent concurrence:** QA-P2B-01 **closed in substance** (disclosure
wording verified verbatim in all three locations + accurate against my probe-c measurements;
`referrerpolicy` effectiveness proven non-vacuous — my own harness records a Referer from a normal
HTTP-origin fetch and records none from the runner on both committed browsers; `navigate-to` genuinely
unimplemented in Chromium 159/Firefox 159, and no sandbox flag forbids self-navigation — the docs
state exactly that, no overclaim), QA-P2B-02 **closed** (source + S3-17 + my legacy-vs-current text
comparison), -03 **closed** (labels present; my §4 counts match), -04 **closed** (+ my finding
AUD-P2B-02 nuance), -05 **open/informational** (agree; widened by AUD-P2B-03 evidence), -06
**open/informational** (agree; my flood probes: 50-row cap, merged identical messages, responsive),
-07 **closed as documented residual** (agree; my detach probes confirm both messages), -08 **closed**
(committing vs non-committing wording matches my measurements exactly: 1 hit + death on 200, realm
alive + repeatable hits on 204), -09 **closed** (cycle-log line re-read at HEAD).

---

## 6. Test-quality audit (my own greps/reads)

- No `.skip`/`.only`/`fixme`/`slow` anywhere under `tests/` (0 matches); `forbidOnly` on CI; retries 0
  locally — no conversion of failures to passes was structurally possible.
- The spec contains **no `waitForTimeout`** (0 matches); the only `setTimeout` occurrences are inside
  *cell payload strings* (legitimate fixture mechanics: async settle/abort budgets). All waiting is
  `expect.poll`/selector waits; `runCellAndWait` first requires the prompt to reach
  `[*]|[n]|[!]`, then to leave `[*]` — the S3-11 pre-click-state race fix, reviewed as genuine.
- Every row asserts exact values where knowable (exact output lines/classes and `errBefore + 4` in
  S3-05; exact `Out:` shapes; exactly 100,000 chars + note; exactly 500 + 1 rows; exact frame
  attributes; exact harness counts). S3-15's counts are literal, not `>=`.
- `trackErrors` allowances: exactly **two** non-empty lists in the whole spec — the four documented
  CSP-refusal strings (S3-04) and the two row-scoped floating-error strings (S3-17, justified: the
  same floating errors surface identically on the legacy app — my probes confirm; `expectNone` also
  allows `favicon` on HTTP, pre-existing P2-A behavior). 16 declarations, 16 `expectNone()` calls.
- Egress counter: module-level in `tests/helpers.js` = per-worker (each worker boots its own server
  on an ephemeral port); reset at S3-04/S3-16 start; no other row touches the routes; my independent
  harness reproduces the zero-hit and one-hit results, so the repo counter is not the only proof.
- S3-09 uses an **API-boundary double** (`HTMLIFrameElement.prototype.srcdoc` no-op via
  `addInitScript`) — not an app hook; no new `window.*` hook exists (runtime `[]`, §2.3).
- S3-08 genuinely forges window-channel messages from a real HTML preview; my probe extends the same
  forgery from the host page (incl. `init`/`ready`) — also inert.
- Non-vacuity of the beyond-minimum rows: S3-13/14/15/16/17 all fail/pass on the byte-exact control
  exactly as classified (§3 A); S3-16's empty-Referer assertion is non-vacuous on my recorder (§2.6);
  S3-12 fails on `36865c9` and catches 3 of my 4 mutants (the fourth → AUD-P2B-02).
- Test-only wait widening (30→60 s): `waitForApp` in helpers (comment cites the QA-P2A-04 class) and
  the prompt poll. Judged per §4: **does not mask a real boot/run regression** — measured headroom is
  30–60×, and the widening demonstrably did not suppress the flake itself.
- `console.table` no-op correction: §1.1/§7.1/cycle-log final texts are all accurate (I re-read the
  `1eefb88` source: `safeString(_JSON_stringify(arg, null, 2))` evaluates the stringify **before**
  entering `safeString`, so the throw propagated on the old code too — the `bf4753c` change is
  spec-literal; S3-05 cell 7 is a regression lock; cell 6 is the sole discriminator, reproduced
  4/4 on my Control B).
- QA made no test changes in its own batches (`git diff 99188ce..c6b1936` spec diff additive-only —
  re-verified; zero removed lines), and the P2-A specs/Phase 1 specs/helpers-before are byte-equal
  across the chain except the labeled helpers additions.

## 7. Documentation & scope audit

- **Scope:** `git diff --name-status 36865c9..HEAD` = app + `tests/helpers.js` (77 lines, harness
  only) + new spec + 5 doc files; `package.json`, `package-lock.json`, `.github`,
  `playwright.config.js`, pinned plan, rollback fixture, Phase 1 specs, P2-A specs, prior reports —
  **unchanged** (empty diffs / blob-equal, re-verified). The app diff is the 8 described hunks
  (badge CSS, header, langSelect, JS engine, 3 inspector, pre-warm); zero frozen-contract token
  appears on any diff line. The IIFE stays closed (only the two handshake `window.addEventListener/
  removeEventListener` lines are host-realm additions outside the bootstrap string).
- **Trust model / record §1-§9 / handoff §14 / cycle log:** all §1.3/§14 claims checked line-by-line
  (§5 statuses). The disclosure sentence is verbatim-identical across handoff §14, trust model
  (N01 paragraph + §4 bullet) and record §1.2/§2/§9, and matches my measured behavior in both
  navigation classes, on both browsers. The `filename:lineno` snippet loss is stated (and the
  legacy snippet confirmed present in `36865c9`'s host `error` listener by source read). Stale
  items: AUD-P2B-01 only. No overclaim found anywhere in the four artefacts; the strongest live
  claims ("Subresource egress … is blocked by the CSP", "one outbound request per realm [committing]")
  were each reproduced by my own harness.
- **Plan §12 checkpoint:** JS execution was **kept** (not removed) — a separately reviewed
  compatibility decision with the negotiated change documented in handoff §7 + record §2 + trust
  model (9 items, all re-verified behaviorally); earliest-batch order (Phase 0/1 before Phase 2)
  held historically.
- **QA report:** figures re-derived independently (§4 A–E, §3, §5 statuses) and matched; duplicate
  15.1 heading = AUD-P2B-06.

## 8. Accepted residuals (P2-B carries, with my independent agreement)

1. **Self-navigation egress** (disclosed, QA-P2B-01/-08 wording): committing → exactly 1 request
   per realm then fail-closed death; non-committing (204/205/abort) → 1 request per **navigation
   attempt**, each requiring an explicit user Run; payload limited to cell-created/user-placed data;
   no Referer on the committed browsers; `navigate-to` unimplemented → no CSP-only fix. Verified.
2. **No CPU/time/memory limits** — a runaway cell can block the main thread (Phase 3 item).
3. **In-realm interference** — a cell can corrupt its own realm/protocol incl. hanging its own and
   subsequent runs until reload (probe-e; see AUD-P2B-04). Never reaches the host (proven).
4. **Host-side mid-run detach** leaves the run pending until reload (QA-P2B-07; not cell-reachable).
5. **O(messages) error-log rebuilds**, 50-row cap + identical-message merge (QA-P2B-06; probe-
   measured; Phase 3 availability item).
6. WebRTC/DNS-prefetch-class browser gaps not asserted either way; the realm holds no host secrets.
7. `trackErrors` substring allowlists; `NB_APP_PATH` whole-suite redirect (banner-verified); CDN
   pinning without SRI — all carried from P2-A unchanged.
8. The sandbox realm's own console lines (outside the shim) are browser-only (QA §11.7 — by design).

## 9. Blocked items (blocked ≠ passed) — G2 impact stated

| Item | Status | G2 impact |
| --- | --- | --- |
| WebKit / other browsers in the **committed** matrix | **BLOCKED** by the matrix definition (config ships chromium+firefox only). My **supplementary** WebKit run (§4 M) passes every isolation row and exposes two fidelity gaps → AUD-P2B-05. | **Non-gate.** The plan's matrix convention across G0/G1/G2 has been Chromium+Firefox; prior decisions held WebKit non-blocking and I agree — nothing in G2's clauses is WebKit-dependent. If WebKit ever enters the matrix, the fidelity gaps are entry criteria, not retroactive failures. |
| `referrerpolicy` on WebKit | **Verified NOT to suppress** the self-navigation Referer there (supplementary) | non-gate (outside matrix); carried as a prerequisite note |
| Real Pyodide + matplotlib | **BLOCKED** (unchanged from P2-A; ~12 MB CDN; committed rows are labeled doubles) | **Non-gate**: the Python engine is byte-identical through this chain (0 diff tokens); no G2 clause depends on the real runtime; the JS isolation result is engine-independent. Carried. |
| Real `sql.js` edge behaviors | **BLOCKED** beyond the auditor's earlier single-table probe | non-gate, unchanged |
| True CDN-outage behavior | **BLOCKED** (boot failure probed by API stub — S3-09 — not by network denial) | **Non-gate**: an outage makes the app unbootable or the sandbox fail closed — no unsafe state; availability is Phase-3/5 territory. Carried. |
| Native OS pickers | **Out of scope** (Phase 1 boundary; API-boundary doubles) | non-gate, unchanged |
| No execution timeout / cancellation / watchdog | **Phase 3 by plan text** (§6) | non-gate: G2's clauses contain no availability requirement |
| Stability ×5 at default parallelism | Environment-sensitive (§4 G–J, AUD-P2B-03) | non-gate: every miss is wait/noise-class; all boundary assertions green in 4 clean full executions (66/66, 382/382 twice, 330/330) |

## 10. What this audit did NOT verify (explicit)

Real Pyodide/matplotlib and real sql.js edge behavior (doubles; unchanged from P2-A); true network
outage of the CDNs; WebKit **as supported** (supplementary evidence only); native OS picker flows;
SRI/upstream-equality of the pinned cdnjs artifacts; pixel-level appearance (computed styles/DOM only);
multi-tab Studio-Bus delivery semantics beyond the committed rows (Phase 4 contract, untouched here);
fuzzing beyond my enumerated payload families; long-session memory growth; the 204-navigation class on
origins/browsers outside the matrix; anything on `origin/wp/phase1` (Phase 2 commits are local by
design). Nothing above was counted as passing.

## 11. Identity / evidence table (auditor-derived, HEAD `7ff5e00`)

| Item | Value | Matches claims? |
| --- | --- | --- |
| `git rev-parse HEAD` | `7ff5e002d5985c69835b8124b02b12be1d9c4830` | frozen candidate ✔ |
| `git rev-parse HEAD:scripts/notebook-studio.html` = `git hash-object` (working tree) | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` | required ✔; equals `c6b1936` blob (app identical c6b1936..HEAD ✔) |
| CRLF checkout | 192,430 bytes; SHA-256 `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225` | record §4 ✔ |
| CRLF pairs / bare LF / bare CR | 4,872 / 0 / 0 (pure CRLF) | ✔ |
| LF-normalized | 187,558 bytes; SHA-256 `57C28954CF5E9577DFFE3E7691B1E8137ED3D630496F2C657366219CFF191941` | ✔ (= blob size) |
| Lines / non-blank (`Get-Content`) | 4,547 / 4,546 | ✔ |
| `git diff --check` (working tree; scoped `36865c9..HEAD` scripts/tests/config/pkg/CI) | exit 0 / exit 0 | ✔ |
| Pinned plan / rollback fixture | `9941b6ba…` / `d0dddc01…` unchanged | ✔ |
| Control blobs | `36865c9` → `70c1af89…` (165,562 B) ✔; `1eefb88` → `42cfb3c0…` (186,501 B) ✔ | byte-exact |
| `git status --porcelain` during audit | empty (except this file, added) | ✔ |
| Test inventory | 382 tests / 6 files; 66 P2-B (33/browser) | ✔ |
| Inline syntax | OK — 149,248 chars; `node --check` exit 0 | ✔ |
| Environment | Node v24.20.0; Playwright 1.65.1; Chromium 159.0.8154.6; Firefox 159.0; WebKit 27.2 (supplementary); Windows 11 x64 | ✔ |
| Push state | `origin/wp/phase1` = `3b4359f` — nothing pushed by anyone in this chain; the auditor pushed nothing | ✔ |

## 12. Gate G2 declaration statement

**G2 is hereby DECLARED** for the committed matrix (Chromium 159 + Firefox 159, `file://` + loopback
HTTP) on HEAD `7ff5e00`, app blob `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`, on the combined
strength of the approved P2-A chain (`36865c9` amendment) and P2-B (this decision, APPROVE WITH
FINDINGS). All four G2 clauses plus the runtime-validation proviso are satisfied with
independently re-derived evidence (§2.1); the Phase 2 checklist of plan §5 is evidenced end-to-end.

**Carried forward (Phase 3+), none of it G2-blocking:** execution timeouts / cancellation / per-run
watchdog incl. the QA-P2B-07 detach and the AUD-P2B-04 in-realm hang; error-log DOM work reduction
(QA-P2B-06); real Pyodide/matplotlib + real sql.js runtime coverage; true CDN-outage behavior and
integrity pinning (SRI); native picker coverage; WebKit support prerequisites (AUD-P2B-05) if it
ever joins the matrix; documentation/test hardening nits AUD-P2B-01/-02/-03/-06. None of these is
represented by a passing claim anywhere in the artefacts.

*Auditor housekeeping: the application, tests, helpers, pinned plan, rollback fixture, handoff,
trust model, implementation record, cycle log, P2-A records and both QA reports were not modified
by this audit; temporary files live under `%TEMP%\opencode\nb-audit` (deleted after) and
`%TEMP%\nb-audit-*.html`; the only repository write is this file; nothing was pushed, merged,
reset, cleaned, stashed or branch-switched.*
