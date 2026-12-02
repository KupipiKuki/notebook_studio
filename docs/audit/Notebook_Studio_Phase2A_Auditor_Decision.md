# Notebook Studio — Phase 2 P2-A independent auditor decision

Auditor: independent (spawned reviewer, not the coder, not QA/QC).
Date: 2026-12-02. Branch `wp/phase1`, HEAD at first review `8dce39e5ca55ce0e16d2839e01e868ea1f14c7fc`.
**Amended 2026-12-02 after the coder's AUD-remediation pass `6eb0a7d` and QA's re-verification
`114b6f3` (HEAD at amendment `114b6f35afaf86fdb3d548e567b7b614447eed39`, app blob
`70c1af89a2164a1ae6ea693cbfdf07a02c301481`) — see §12. The top-line decision is now APPROVE.**
Subject: the P2-A chain `3b4359f` (approved Phase 1 follow-up) → `d88e1f9` (implementation) →
`5024106` (QA report + strengthening) → `de7f3d4` (QA-P2A-01 remediation + DOMPurify 3.5.1) →
`f40514c` (QA re-verification) → `8dce39e` (QA-P2A-09 doc correction) → `5f6a51a` (auditor decision)
→ `6eb0a7d` (AUD-P2A remediation) → `114b6f3` (QA re-verification).
Binding spec: `docs/remediation/Notebook_Studio_Phase2A_Handoff.md`. Trust contract:
`docs/security/Notebook_Studio_Trust_Model.md`. Plan: `notebook_studio_remediation_plan.md`
§5 Phase 2 / G2 and §12 (both verified byte-unmodified across the chain).

This decision covers **P2-A only**. It does **not** close G2 and does not cover P2-B.

---

## 1. DECISION: APPROVE *(amended; originally APPROVE WITH FINDINGS)*

> **Amendment note (2026-12-02, §12):** the coder's remediation pass `6eb0a7d` closed all four
> actionable findings (AUD-P2A-01/-02/-03/-04); QA re-verified green (`114b6f3`, §13). The
> independent re-derivation in §12 confirms each closure. AUD-P2A-05 and QA-P2A-10 remain accepted
> informational residuals. **P2-A is APPROVED. G2 is still NOT declared here** — P2-B (N01,
> JavaScript execution realm) remains open and the G2 gate decision belongs to the orchestrator.
> Everything below is the original decision on `8dce39e`, preserved unmodified as history except
> this banner and the header line.

N02, N03, N12, N14 and the HTML-preview resize bounds are **closed in the implementation**, each
verified independently from the application source **and** from the auditor's own runtime probes
(payloads and assertion shapes distinct from the committed tests), in addition to the committed
suites. No boundary defect was found. No scope violation (P2-B, storage keys, schema, Studio Bus,
output persistence, dependencies, CI) exists in the chain. The QA-P2A-01 remediation is real and
its strengthened regression guard demonstrably isolates exactly the QA-P2A-01 defect.

Five findings are recorded (§5): one Low functional regression introduced by the P2-A HTML-preview
companion-CSS neutralization (**AUD-P2A-01**, sandbox-confined, non-blocking), two Low
documentation/harness accuracy items (**AUD-P2A-02/-03**), two Informational notes
(**AUD-P2A-04/-05**). None reopens a P2-A boundary; none requires stopping the batch. They are
listed here for the coder and the G2 orchestrator, with reproductions.

Environment caveat: on the audit day the CDN path was measurably slower than during the
coder/QA runs; every failure the auditor observed anywhere (26 in the full matrix, 1+2 in the
strengthening runs, 3 in the low-concurrency re-run) was a 30-second **boot** timeout with zero
assertion failures, and every such instant passed on re-run with a 120-second budget (§4 table F).
The security spec itself was 54/54 and 270/270 on the audit machine without retries. This is a
test-budget reliability gap (**AUD-P2A-03**), not an application defect.

---

## 2. Basis — per-finding verdicts with independent evidence

### N02 — CSS into the host document: **CLOSED**

- Source (`316ea8a…`): `executeCss` (line 3221) only produces `{type:'css',code}`; no host `<style>`
  write exists — `'<style>' + code` host pattern absent (auditor grep + S2-12 guard);
  `buildCssPreviewFrame` (1995) sets `iframe.sandbox = ''` (empty attribute) and a `srcdoc` whose
  `<head>` contains the CSP meta (`default-src 'none'; style-src 'unsafe-inline'; img-src data:;
  font-src data:; media-src data:; form-action 'none'; base-uri 'none'`), a fixed chrome `<style>`,
  then `'<style>' + neutralizeStyleEnd(code) + '</style>'` and a fixed `#css-preview-sample` box.
- Runtime (AUD-01, Chromium + Firefox, `file://`; distinct payload from S2-01): host `<style>` count
  containing markers = 0; host toast `letter-spacing` unchanged; `window.__audCss` undefined;
  preview sample computes `rgb(44,45,46)` / `font-weight: 900` and the preview body computes the
  cell background — i.e. the stylesheet is **really applied inside the iframe** (QA-P2A-01
  remediation behavior confirmed independently); `head style` count = 2; `body.children` exactly
  `['DIV#css-preview-sample']`; 0 `img`/`script`/`iframe`/`link` elements from the cell text; a
  Playwright request listener recorded **zero** attempts to the `@import`/`url()` hosts — the CSP
  blocks external fetch even with a live stylesheet; re-created identical isolation after tab
  switch.
- `</style` breakout: `neutralizeStyleEnd` (`/<\/style/gi → <\/style`) covers the only raw-text-end
  terminator of a `<style>` element; `</styleX` is neutralized as a prefix and never forms a valid
  end tag; uppercase covered. Verified inert at runtime in both preview types.

### N03 — output snapshot / restore / export: **CLOSED**

- `\bcell\.output\b` → 0 matches in the app (auditor grep; also S2-12). Producers build blocks from
  data they own (`createOutputContext`, 1767); `runCell` (2993) sets
  `cellData.outputModel = { blocks: ctx.blocks }` on success and after the catch (partial output
  preserved) and never reads DOM markup; the single renderer (1784) is DOM-API/`textContent` only;
  the only `innerHTML` writes in the output path are the permitted clear and sanitized Markdown
  (`view.innerHTML = safe`, 1846).
- Restore (`renderCells`, 2839) calls `renderOutputBlocks(..., live=false)` only after
  `cellInstances.set` (editor available for Format/dblclick). Import/legacy payloads:
  `normalizeCellRaw` (2293) builds a fresh cell record, so stored/imported `output` and
  `outputModel` keys are **dropped** — AUD-03 seeded a storage cell carrying a malicious
  `output`/`outputModel` and the loaded page rendered **zero** output elements and executed nothing.
- Transience across every sink (AUD-03, both browsers): `np_notebook_state` — exact top-level key
  set `{activeId, notebooks, schemaVersion, unsavedNotebookIds}`, `schemaVersion: 1`, exact per-cell
  key set, no `outputModel`/`"blocks"`/rendered text; JSON export and `.nb` save download
  (`persistedNotebookJson` → `toPersistedCell`, 3966/2093) — same shapes; `.ipynb` — `outputs: []`
  on all cells; Markdown export — content only; reload — `.cell-output` children = 0.
- `.nb` round-trip: safe — the import path already ignored the transient fields pre-fix (baseline
  verified: 3b4359f serialized `JSON.stringify(nb)` including `output` HTML; `normalizeCellRaw`
  dropped it on load). Removing the fields from the bytes changes no round-trip semantics;
  compatibility change #5 in the record is accurate.
- **No path reintroduces raw HTML restore**: the only string-sink for cell-derived HTML is the
  `html` block's `srcdoc`, which is (a) live-run only, (b) inside an opaque-origin sandbox, and (c)
  absent from all persisted/exported forms.

### N12 — Markdown fail-closed: **CLOSED**

- `sanitizeMarkdownHtml` (1742) returns `null` for missing/throwing/non-string DOMPurify;
  `executeMarkdown` (3249) throws before rendering on missing `marked`/`DOMPurify`, treats `null`
  as rejection, and on any failure appends `Markdown output withheld: …` + escaped source (`raw`
  block) + `logError`; restore re-sanitizes (1834) and export re-sanitizes (3380) with the same
  fail-closed fallback.
- Auditor matrix (AUD-04): five broken-dependency modes — `marked` missing, `marked.parse` throwing
  (`AUD marked boom` surfaced verbatim), `DOMPurify` undefined, `DOMPurify = null`, and
  `DOMPurify.sanitize` returning a **non-string** (`42` → "HTML sanitizer rejected the output") —
  all fail closed with the withheld line + literal `<b>…</b>` as text, ≥5 error-log entries, no
  page error; plus the restore leg (render clean, remove `DOMPurify`, re-render) fails closed.
  (The committed tests cover undefined/throwing; the non-string-return mode is auditor-new.)
- Battery (AUD-05, 16 fresh payloads incl. svg-`<style>` mXSS shape, `math/mtext/table/mglyph/style`
  nesting, `noscript`/`textarea`/`select-option` parse-shape attacks, `listing`, newline-entity
  `jav&#10;ascript:`, data-URI SVG `img`, conditional comment, `formaction`, leading-space
  `javascript:`, svg `animate@values`, `div onclick`): 0 handler attributes, 0 `javascript:` URLs on
  loadable attributes, 0 script/style/iframe/object/embed/form/input/button/select/textarea, 0
  meta/base/link, 0 `style` attributes, 0 `__b*` globals created; positive control confirms payloads
  reached the renderer as elements (imgs/anchors survived). Re-render with a broken sanitizer fails
  closed.
- DOMPurify 3.5.1: runtime `DOMPurify.version === '3.5.1'` (both browsers); script src exactly
  `https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.5.1/purify.min.js` (same cdnjs path as 3.0.9,
  single purify tag); the page's external script hosts are exactly `{cdnjs.cloudflare.com}` —
  **no new dependency** (`package.json` untouched in the chain). The sanitizer configuration is
  byte-identical to `d88e1f9` (`git diff d88e1f9..de7f3d4` shows the bump as a one-line href change
  plus `buildCssPreviewFrame`). No regression: 54/54 and 270/270 security rows with 3.5.1.
- Residual honesty: whether the cdnjs 3.5.1 artifact equals the upstream release was **not**
  verified (QA §12.11 says the same) — CDN pin is a version, not an integrity guarantee (SRI absent).
  Disclosed in trust model §4; accepted.

### N14 — error-log injection: **CLOSED**

- Rows built exclusively with `createElement`/`textContent` (1522-1624); source class token
  sanitized (`[^a-z0-9_-]` stripped, fallback `general`); buttons carry only
  `data-error-action`/`data-error-id`; one delegated listener on the static `#errorLogList`
  (1506-1520), registered outside the render function; `window.copyErrorText`/`window.dismissError`
  absent (grep: 0 hits for `onclick="`, `onerror="`, `onload="`, `window.copyErrorText`,
  `window.dismissError` anywhere in the app).
- Auditor runtime (AUD-06) drove the log through a **real application error** (invalid JSON cell —
  no JS-cell execution needed): the browser's JSON message containing `<b>not` rendered as literal
  text, 0 `img`/`b` elements inside the row, 0 `[onclick]` attributes, exactly one row with merge
  pill `×2` after the second identical error, copy button wrote the exact message string through a
  labeled clipboard double, dismiss removed the row (error count → 0), and both globals are
  `undefined`. The committed S2-08 (JS-throw path with the entity breakout) additionally passes.
- The committed S2-08 copy/dismiss functionality checks and the merge/cap/empty-state/scroll
  behaviors are unchanged.

### Resize bounds: **CLOSED**

- Handler (3518) matches handoff §7.2 verbatim: `typeof height === 'number' && isFinite(height) &&
  0 ≤ height ≤ 20000`, `contentWindow === e.source` identity against `.html-preview-frame` only,
  `Math.max(120, Math.ceil(height))` display clamp, Δ>3 guard.
- Auditor matrix (AUD-07, both browsers): `20000.5`, `20001.5`, `-0.5`, string, `NaN`, `Infinity`,
  `{valueOf:()=>500}` all rejected (height unchanged); `500` → `500px`; `3.7` and `-0` accepted and
  clamped to `120px`; `20000` accepted; message from the **CSS preview's** content window ignored;
  `source: null` ignored; post-restore message from a **stale (destroyed) html-preview window proxy**
  inert (no frame resurrected, no error).
- Pre-fix baseline confirmed hostile: 3b4359f handler (git show) accepted `999999`/`20001` (only
  `typeof 'number'`), demonstrating the guard is against a real prior hole.

### HTML preview (Q4)

- `sandbox` attribute is exactly `allow-scripts allow-modals allow-forms`; the string
  `allow-same-origin` occurs nowhere in the app (grep; S2-12 guard). Runtime (AUD-02): in-frame
  `parent.__audPwn = 1` throws **SecurityError** and `!!parent.document` throws (both captured from
  inside the frame on both browsers — opaque origin proven, not just attribute-inspected); host has
  no marker element, no marker styles, `window.__pwned`/`__audComp` undefined; companion CSS applies
  **only inside** the frame (sample marker computed `rgb(51,52,53)`).
- Not auto-restored: after tab switch the cell shows the placeholder and no iframe, and the raw
  source string (`AUDRAWCODE`) appears nowhere in the restored output; after reload nothing is
  restored. The compatibility change is explicitly documented in the handoff preamble, trust model
  §2/§3 rule 3 and record §3.1, and accepted here as a deliberate narrowing (no restore = nothing
  semi-trusted to pass the renderer). The plan §12 pattern of "documented compatibility change" is
  satisfied.

---

## 3. Negative / mutation control table (auditor-re-run)

| Control | Command | Expected | Auditor result |
| --- | --- | --- | --- |
| Extraction A | `cmd /c git show 3b4359f:scripts/notebook-studio.html > %TEMP%` | byte-exact | `git hash-object` = `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` = `git rev-parse 3b4359f:…`; 148,761 bytes (pure LF); app boots |
| Extraction B | same for `d88e1f9` | byte-exact | hash `587d13076cd20ee21a00f1bdbcdad1511938464c`; 164,448 bytes |
| Control B — pre-P2-A baseline | `NB_APP_PATH=%TEMP%\…3b4359f… npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list` | **38 failed / 16 passed**, assertion-only | **38 failed / 16 passed**; failing rows exactly S2-01/04/04b/05/06/07/08/09/10 ×4 combinations + S2-12 ×2; pre-green guards S2-02/03/11a/11b; **0** goto/waitForSelector timeouts in the whole run → the pre-fix app booted and every failure is a property assertion |
| Control A — QA-P2A-01 regression guard | `NB_APP_PATH=…d88e1f9… -g "S2-01"` | 4 failed on the preview-content defect | **4 failed** (chromium+firefox × file+http), first assertion = `expect(inner.locator('#css-preview-sample')).toHaveText(...)` → **element(s) not found** (spec line 105). The host-isolation assertions (86-99) sit **before** it and passed → the row fails precisely on the applied-CSS/sample defect, not on host injection. Non-vacuity for the d88e1f9 defect class proven independently (matches QA §12.4, whose own CSS-in-body mutant produced the `rgb(1,2,3)` vs `rgb(0,0,0)` applied-CSS failure) |
| Banner (QA-P2A-06) | grep `NB_APP_PATH override ACTIVE` in run outputs | visible when set, silent when unset | 0 occurrences in the two default-app runs; 52 across the two override runs |

---

## 4. Independent run log (exact counts, this machine, Node v24.20.0 / Playwright 1.65.1)

| # | Command | Result |
| --- | --- | --- |
| A | `npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list` | **54 passed / 0 failed** (27/browser: 13 @file + 13 @http + 1 static) |
| B | `npx playwright test tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **27 passed / 1 failed** — `[chromium] QA-S2-06 @http`, `page.goto` exceeded the 30 s per-test timeout (boot class; passes in isolation) |
| C | `npx playwright test --project=chromium --project=firefox --reporter=list` (full matrix) | **290 passed / 26 failed** — all 26 are boot timeouts (23 `page.goto`, 1 `page.click`, 1 `locator.click`, 1 cascade "browser closed"); 25 firefox+chromium in phase1-import/phase1-persistence (30 s budget), 1 in phase2-qa-strengthening; **0 assertion failures**; all 54 phase2-security rows passed inside this matrix |
| D | security spec `--repeat-each=5` | **270 passed / 0 failed**, no skips |
| E | strengthening spec `--repeat-each=5` | **138 passed / 2 failed** — both firefox @http `page.goto` 30 s timeouts (boot class) |
| F | phase1-import + phase1-persistence + strengthening at `--workers=4`: 257 passed / 3 failed; the three failed rows re-run with `--timeout 120000` | **6/6 re-run passed** (each 5.8–8.4 s) → failures were CDN-boot budget, not behavior |
| G | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2 passed / 0 failed** |
| H | `npx playwright test --list` | **316 tests in 5 files** (matches record §8.3 and QA §12.9) |
| I | `node tests/check-inline-syntax.mjs` / `node --check tests/check-inline-syntax.mjs` | OK — inline script 1: OK (126,451 chars) / exit 0 |
| J | Auditor probe suite (`%TEMP%`, deleted): AUD-01..AUD-12 + diagnostics, chromium+firefox | **24/24 passed** (file:// origin) |
| K | Control B / Control A / banner | see §3 |

Failure-class analysis for B/C/E: `tests/phase2-security.spec.js` carries `test.setTimeout(120000)`
(QA-P2A-04) and never flaked (54+270+54+…≈480 executions on this machine, 0 failures). The Phase 1
and QA-strengthening specs keep the 30 s default and a 60 s `page.goto`; with the CDN latency
observed today the `load` event (five cdnjs files) can exceed 30 s under parallel load. The fix
pattern is already proven in the repo; it was simply not applied to those files — **AUD-P2A-03**.

---

## 5. Findings (AUD-P2A-*)

### AUD-P2A-01 — HTML preview loses its chrome reset when any CSS cell supplies companion CSS (Low, functional/cosmetic; new, auditor-found)

`executeHtml` (3205) builds companion CSS with its own wrappers (`'\n<style>\n' + cssVal +
'\n</style>\n'`); `buildHtmlPreviewFrame` then passes the **whole** companion string through
`neutralizeStyleEnd` (1974), which also neutralizes the app's own wrapper closers. The preview
document therefore merges companion CSS and the chrome stylesheet into a single `<style>` element
terminated only by the chrome's literal `</style>`; the garbage `<\/style><style>` sequence before
`html, body { … }` invalidates that rule's selector prelude and the CSS parser discards it.
Measured (chromium, `file://`, cell pair html+css; same code path in Firefox):

| Property (preview `body`) | 3b4359f (pre-P2-A) | 8dce39e (current) |
| --- | --- | --- |
| `style` elements in preview | 2 | 1 |
| `margin` | `0px` | `8px` |
| `background-color` | `rgb(255, 255, 255)` | `rgba(0, 0, 0, 0)` (transparent) |
| `overflow` | `hidden` | `visible` |

Security impact: none — the merge keeps all cell text confined to CSS raw text inside the
opaque-origin iframe (verified: companion breakout payload produced 0 elements). Host impact: none.
User impact: HTML previews rendered alongside CSS cells no longer get the white card/no-margin/no-
scrollbar chrome — a fidelity regression against Phase 1 for the documented "companion styles"
feature. Not asserted by any S2 or QA row (S2-02 checks only marker color application).
Reproduction: seed `[html: '<div id=t>T</div>', css: '.t2 { color: red; }']`, run the HTML cell,
compute `getComputedStyle(previewBody).margin` → `8px`.
Suggested fix (coder, one line): neutralize only the user's CSS text inside `executeHtml`
(`cssVal = neutralizeStyleEnd(cssVal)`) and drop the outer `neutralizeStyleEnd(companionCss)` wrap,
keeping the wrappers intact. Not blocking for P2-A (outside its five boundaries), but should be
fixed and documented before G2's "expected appearance" clause is judged.

### AUD-P2A-02 — trust model status line carries the pre-remediation app blob (Low, documentation)

`docs/security/Notebook_Studio_Trust_Model.md` line 4 states the P2-A baseline "app blob
`587d13076cd20ee21a00f1bdbcdad1511938464c`" — that is the `d88e1f9` build. `de7f3d4` edited the
trust model (rule 1) and simultaneously changed the app to `316ea8aeb03f25ae45b2628e08bf833733ee73f7`;
the identity pointer was not refreshed. All substantive content of the trust model is accurate for
the current app (verified line-by-line in §2 above); this is a stale identifier only. The
implementation record §1 is explicitly scoped to `d88e1f9` by its own remediation note, so no
contradiction exists — but the trust model has no such qualifier and reads as the current identity.
Fix: update the blob (and optionally add "remediated by `de7f3d4`, blob `316ea8a…`").

### AUD-P2A-03 — boot-budget fix not applied to the QA strengthening spec and Phase 1 specs (Low, harness/evidence reliability)

QA-P2A-04 fixed the reproducible `page.goto` flake in `tests/phase2-security.spec.js` only. On the
audit machine the same 30 s class broke: 1/28 strengthening (run B), 26/316 full matrix (run C),
2/140 strengthening stability (run E), 3/260 low-concurrency re-run (run F) — every one a boot
timeout, zero assertion failures, and the three R6 failers passed 6–8 s runs at 120 s. Consequence:
the batch evidence "316/316", "28/28", "140/140" is environment-sensitive and not currently
reproducible end-to-end on this machine at default parallelism. Recommendation (test-only): add
`test.setTimeout(120000)` (or a per-spec budget) to `tests/phase2-qa-strengthening.spec.js` and
consider the Phase 1 specs / config; no assertion change. Accepted residual until then: full-matrix
evidence carries boot-noise risk under CDN latency.

### AUD-P2A-04 — `activeOutputSink` leaks when `getPyodide()` rejects (Informational, pre-existing, not P2-A)

`executePython` assigns `activeOutputSink = ctx` **before** `await getPyodide()`; if the loader
rejects, the `finally` that nulls it never ran. The stale sink survives until the next Python run.
Structurally identical to the pre-fix `activeExecutingCellOutput` code (verified in `3b4359f`), so
no regression; impact limited to late stdout callbacks appending `textContent` lines to a dead
context (no HTML/execution path). Suggest moving the assignment inside the `try` in Phase 3
(runtime determinism).

### AUD-P2A-05 — the Markdown boundary trusts the host-realm `DOMPurify` global (Informational, context for P2-B)

`renderOutputBlock`/`exportOutputBlockHtml` feed `sanitizeMarkdownHtml` output into `innerHTML`. If
the in-page `DOMPurify` object is itself malicious (possible from the host realm — e.g. any
JavaScript cell until P2-B closes N01), Markdown HTML can re-enter the host. This is inside the
documented P2-A threat model (JS realm attacker is explicitly out of scope; trust model §4; S2-08
executes by design) and the dependency can only fail-closed when absent/throwing, not when
compromised. Recorded so P2-B inherits it as a design constraint (an isolated realm must own or
verify the sanitizer), not as a P2-A defect.

---

## 6. Test-quality audit (Q8)

- **No `.skip` / `.only` / `fixme` / `slow`** anywhere in `tests/` (auditor grep, 0 matches);
  `forbidOnly` active on CI.
- **No Phase 1 test or fixture edited by anyone in the chain**: `git diff 3b4359f..8dce39e` shows
  only app + `tests/helpers.js` + two new Phase 2 spec files (plus docs); phase1 spec blobs
  identical (`4c9e111…`), pinned plan `9941b6b…`, rollback fixture `d0dddc0…`.
- QA's change to the coder spec at `5024106` was timeout-only (diff lines are exactly the two
  `test.setTimeout(120000)` blocks + comments — audited); the coder did not touch QA artifacts in
  `de7f3d4` (diff empty).
- **Non-vacuity**: strengthened S2-01 fails on `d88e1f9` precisely on the preview-content defect
  (§3 Control A) — its host-isolation assertions alone pass there; the applied-CSS, two-`<style>`,
  `body.children`, 0-element-count assertions are load-bearing. S2-07 is key-level (strictly
  stronger after QA-P2A-08). S2-06 strips `<code>` sources before the inertness bans and keeps
  positive controls (`<strong>bold</strong>`, both notes, `&lt;script&gt;`). Every page row ends
  with `trackErrors.expectNone()` (13/13 and 7/7 declarations audited).
- **No overfit to test IDs**: rows drive the real UI (real Run button, real tab clicks, real export
  menu, real downloads); nothing bypasses the UI to "mount" outputs. `S2-09`'s `defineProperty` on
  `source` is a Firefox `MessageEventInit` workaround around the unchanged app-side check (auditor
  verified the real handler with the same technique and additionally with `source: null`/stale
  proxies).
- **Console allowlists are narrow**: 5 usage sites total; entries are resource-load/CSP-block
  strings (`ERR_FILE_NOT_FOUND`, `Failed to load resource`, `Not allowed to load local resource`,
  `may not load or link to`, `Content-Security-Policy`, `Blocked script execution in`, `sandboxed`).
  Phase 1 callers unchanged (2-arg form at 59 sites). Substring-masking risk = accepted QA-P2A-07
  residual; the auditor observed no error class in any green run that these strings could hide an
  application defect with (boot flakes surface as Playwright timeouts, not console errors).
- **Doubles are labeled and engine-only**: `installSqlDouble` / `installPyodideDouble` used in
  S2-11a, S2-11b and QA-S2-03 only; the real Run button + real DOM assertions remain the test
  surface. Auditor AUD-10 additionally ran the **real sql.js** path green (see §7).
- Mutation/positive controls the auditor ran personally: `output`/`outputModel` fields seeded into
  storage are ignored (AUD-03); JS cell returning an HTML string yields text, never elements, live
  and on restore (AUD-12); exported HTML re-parsed with `DOMParser` is inert with exactly one
  chrome `<style>` and no cell CSS (`--audexport`, `aud-probe-bad.example` absent once the escaped
  source blocks are excluded) (AUD-08).

## 7. Documentation audit (Q10) and scope audit (Q9)

- Identity claims in record §8.2 / QA §12.9: **all independently reproduced** (§8 table below).
- Record §5 negative-control classification and the `Set-Content` extraction pitfall note: the
  auditor used `cmd /c` extraction and verified hashes; the corrupted-pipeline claim was not relied
  on and the pre-fix app booted (0 timeouts) — consistent.
- QA-P2A-09 correction (8dce39e): accurate — S2-01 has never had an `extraAllow` argument
  (spec line 62) and the strengthened row needs none under the remediated app (54/54 on both
  browsers, `expectNone()`); a search of the record for other "S2-01 had an allowlist" claims finds
  none.
- Trust model: status line stale (AUD-P2A-02); §3 rule 1 (real `<style>` in the preview head,
  applied sandbox-internally only, never markup/body-text) verified accurate; §4 non-guarantees
  honest about P2-B, HTML-preview network/CPU, native pickers, CDNs and the two-browser matrix.
  Not stated there: that S2-11a/b use engine doubles (proxies). The record (§4/§6) and QA (blocked
  tables) disclose it prominently, so this is a completeness nit folded into AUD-P2A-02's follow-up
  rather than a separate finding.
- Handoff conformance: S2-01…S2-12 all exist with the required coverage shapes, both origins, both
  browsers; fixtures follow §8.1; the §8.2 negative control was executed per the corrected
  extraction; Definition-of-done items 1-7 verified by the auditor; stop conditions never triggered
  (no new dependency, no weakened test, no P2-B change was needed).
- Scope: chain diff = app (804 lines), helpers (+100), two new specs, five doc files; **zero**
  changes to `package.json`, `playwright.config.js`, `.github`; no storage-key/schema/Studio-Bus
  token appears on any diff line; `new Function('console','nbVars',…)` and `window.nbVars` are
  context-only (P2-B untouched); the IIFE stays closed — the only added `window.` tokens live
  inside the preview iframes' own `srcdoc` script strings.

## 8. Accepted residuals (carried forward, unchanged unless noted)

P2-B open (JS cells execute in the page realm); HTML previews keep `allow-scripts allow-modals
allow-forms` with no CSP/network limit (explicit non-guarantee); `trackErrors` allowlists are
substring filters (QA-P2A-07); `NB_APP_PATH` redirects the whole suite but is now banner-verified
(QA-P2A-06 closed); CDN availability is environmental; DOMPurify pin has no integrity attestation
(SRI); **new context**: AUD-P2A-04/-05 informational items.

## 9. Blocked items (blocked ≠ passed)

| Item | Status at this decision |
| --- | --- |
| Real `sql.js` engine path | **partially unblocked by the auditor**: AUD-10 exercised the real cdnjs sql.js end-to-end (run → `.sql-result-table` with literal-text cells → tab-switch restore) green on Chromium **and Firefox** at `file://`. The committed matrix still tests it via the labeled double; wasm-edge behavior (large results, exotic column types) remains untested. |
| Real Pyodide + matplotlib path | **BLOCKED** (≈12 MB runtime never exercised in this matrix; the committed row is a labeled renderer-path double; stdout/Out:/plot shapes are double-proven only). |
| WebKit / other browsers | **BLOCKED** — not installed; outside the committed Chromium+Firefox matrix. |
| CDNs unreachable (true network failure) | **BLOCKED** — fail-closed Markdown verified by stubbing globals, not by blocking the network; the app cannot boot without its CDN libraries. |
| Native OS pickers (File System Access) | **Out of scope** (Phase 1 boundary; API-boundary doubles only). |
| P2-B (N01 JavaScript realm) | **OPEN by design** — separate batch; not judged here. |
| Gate G2 | **NOT declared by this document.** G2 closure is the orchestrator's decision after reviewing these findings; the plan §12 "expected appearance" clause needs AUD-P2A-01 addressed or explicitly waived. |

## 10. What the auditor did NOT verify (explicit)

- Real Pyodide/matplotlib execution; protocol-relative `@import` shapes and data-URI exfiltration
  channels inside the CSS preview (absolute-URL `@import`/`url()` fetch-denial was verified zero-request);
  50-entry error-log cap and palette/recovery flows beyond the untouched Phase 1 suites; `.nb` F1
  unsaved-flag semantics (Phase 1 code, diff-unchanged); WebKit; network-level CDN outage behavior;
  byte-equality of the cdnjs DOMPurify artifact vs upstream; OS-picker real interaction; pixel-level
  visual parity of previews (only computed styles asserted); fuzzing beyond the listed payload sets;
  multi-tab concurrent autosave races (Phase 1 scope).
- No push, merge, PR, reset, clean, stash or branch switch was performed; the application, tests,
  handoff, pinned plan, rollback fixture, implementation record and both QA reports were never
  modified by the auditor. The only repository write is this file. All temporary probe files
  (`%TEMP%\opencode\aud-p2a\*`, `%TEMP%\aud-*.html`, `%TEMP%\aud-*.txt`) were removed afterwards.

## 11. Identity / evidence table (auditor-derived, HEAD `8dce39e`)

| Item | Value | Matches claims? |
| --- | --- | --- |
| `git rev-parse HEAD` | `8dce39e5ca55ce0e16d2839e01e868ea1f14c7fc` | chain tip ✔ |
| `git rev-parse HEAD:scripts/notebook-studio.html` | `316ea8aeb03f25ae45b2628e08bf833733ee73f7` | **required final app blob ✔** |
| CRLF checkout | 169,302 bytes, SHA-256 `3E20728908C1E3409EF23EE65F8DC81352699022E64179CEFDC2E64BFAD036FC` | record §8.2 / QA §12.9 ✔ |
| LF-normalized | 164,908 bytes, SHA-256 `E25FFA99601A553C8221D2D5E9FD165115F1407423C87608D9BBB5848C58DECA` (= blob size ✔) | ✔ |
| Lines | 4,395 (`Get-Content`), 4,084 non-blank (`Measure-Object -Line`), 4,394 CRLF pairs | ✔ |
| `git diff --check 3b4359f..8dce39e -- scripts/ tests/ playwright.config.js package.json .github` | exit 0 | ✔ |
| `git status --porcelain` (during/after audit) | empty | ✔ |
| Negative-control blobs | `3b4359f` → `6ab704b9…` (148,761 B), `d88e1f9` → `587d130…` (164,448 B), `git hash-object` == `git rev-parse` for both | ✔ |
| Node / Playwright | v24.20.0 / 1.65.1 | matches record §1 ✔ |
| Test inventory | 316 tests in 5 files | ✔ |
| Inline syntax | OK, 126,451 chars; `node --check` exit 0 | ✔ |

---

*Original decision on `8dce39e`: APPROVE WITH FINDINGS (AUD-P2A-01..05; none blocking).
Superseded as to the top line by the amendment below.*

---

## 12. Post-decision amendment — AUD-remediation re-verification (2026-12-02, HEAD `114b6f3`)

Subjects: coder remediation commit `6eb0a7d` (AUD-P2A-01/-02/-03/-04; record §9) and the QA/QC
re-verification `114b6f3` (report §13). Binding spec and trust contract unchanged. The auditor
modified none of: application, tests, QA reports, implementation record, handoff, pinned plan,
rollback fixture, or QA's cycle-log entry.

### 12.1 Amended decision: **APPROVE** (P2-A only — G2 still NOT declared, P2-B remains open)

All four actionable findings are closed with independent re-derivation; no new blocker; AUD-P2A-05
and QA-P2A-10 stand as accepted informational residuals (§12.5).

### 12.2 Per-finding closure — independent evidence

**AUD-P2A-01 — CLOSED.** Source (`git diff 5f6a51a..114b6f3 -- scripts/notebook-studio.html`,
17 app lines total): `executeHtml` now wraps each CSS cell value as
`'\n<style>\n' + neutralizeStyleEnd(cssVal) + '\n</style>\n'` (neutralization moved to the producer,
user text only) and `buildHtmlPreviewFrame` concatenates the companion string **without**
re-neutralizing it, so the app's own wrapper closers survive and the chrome `<style>` stays a
separate element. `buildCssPreviewFrame` is byte-unchanged by this pass (diff-confirmed).
Runtime (my probes AUD2-01/-02/-03, Chromium **and** Firefox, my own payloads):

| Property (HTML-preview body) | `3b4359f` (round-1 audit) | `8dce39e` (round-1 audit) | `70c1af89` now |
| --- | --- | --- | --- |
| `<style>` elements in preview | 2 | 1 | **2** |
| `margin` | `0px` | `8px` | **`0px`** |
| `background-color` | `rgb(255,255,255)` | `rgba(0,0,0,0)` | **`rgb(255,255,255)`** |
| `overflow` | `hidden` | `visible` | **`hidden`** |

Also re-measured: companion CSS still applies inside the iframe (marker computes `rgb(61,62,63)`);
the `</style><script>/<img onerror>` companion payload stays inert **CSS text** (0 `img` elements,
script count exactly 1 = the app's own resize script, `body.children` = `['DIV','SCRIPT']`,
`__aud2brk` undefined in frame and host); **two** CSS cells produce **3 separate** styles
(companion, companion, chrome — confirming QA's note that "2" is fixture-specific and N+1 is the
real invariant) with the reset surviving; the CSS-cell preview path is behaviorally unchanged
(`sandbox=""`, CSP meta, applied stylesheet, `body.children = ['DIV#css-preview-sample']`).
**Regression guard verified:** the new S2-02 assertions fail **4/4** (chromium+firefox × file+http)
against the byte-exact `8dce39e` app (`git hash-object` = `316ea8aeb03f25ae45b2628e08bf833733ee73f7`
= `git rev-parse 8dce39e:scripts/notebook-studio.html`, 164,908 bytes) with the first — and only —
assertion failure at `tests/phase2-security.spec.js:209`, `Expected: 2 / Received: 1` (the head-style
signature), while the earlier companion-color assertion still passes there; they pass **4/4** on the
remediated app; and the whole S2-02 row is still pre-green on `3b4359f` (4/4 ok inside the 38/16
control run), so the negative-control classification is unchanged.

**AUD-P2A-02 — CLOSED.** The trust-model status line now cites
`70c1af89a2164a1ae6ea693cbfdf07a02c301481`, which equals my independently computed
`git rev-parse HEAD:scripts/notebook-studio.html` at `114b6f3` (and at `6eb0a7d` — QA touched no app).
The added engine-path paragraph is accurate: doubles are labeled and used only in S2-11a/S2-11b/
QA-S2-03 (re-grepped), the real sql.js credit to my own probe (AUD-10) is correctly cited, and the
real Pyodide/matplotlib path is stated as blocked. The §3/§4 content I verified in §2/§7 remains
byte-identical otherwise.

**AUD-P2A-03 — CLOSED.** `playwright.config.js` gains only `timeout: 120000` + comment (7 lines,
test-only); both `test.setTimeout(120000)` blocks in `tests/phase2-security.spec.js` are kept (not
reverted); no assertion anywhere was altered (spec diff is +20/−0, config diff has no assertion
tokens). At default parallelism on this machine the full matrix re-ran **316 passed / 0 failed**
with **zero** timeout-class lines, the strengthening spec **28/28**, and its stability pass
**140/140** — the round-1 boot-timeout class no longer reproduces. Honest record-keeping: my first
capture attempt of the two big runs was corrupted by an auditor-side file-lock collision
(PowerShell `Tee-Object` contention) and showed meaningless partial counts; I voided those runs and
re-executed both cleanly with isolated `cmd /c` redirection (§12.3 rows marked "clean re-run").

**AUD-P2A-04 — CLOSED.** Source order verified directly: `const py = await getPyodide();` now
precedes `activeOutputSink = ctx;`; the assignment sits between the await and the `try` (nothing can
throw in between, and the `finally` clears any assignment that happened), so a rejected loader
installs no sink. Wording nit only: record §9.1 / report §13.6 say the assignment is "inside the
existing `try`/`finally`" — it is strictly immediately before the `try` — the guarantee they claim
holds regardless. Behavior re-probed with my own labeled loader double (stores `stdout`/`stderr`
callbacks, rejects): on `70c1af89` a late `stdout('LATE-STDOUT')` after the rejection adds **nothing**
(1→1 output lines, text unchanged); on byte-exact `8dce39e` the identical probe yields **1→2** lines
(the stale sink existed) — independently reproducing QA's decisive table. Success path re-probed
unchanged (mid-run stdout + `Out: PY-OK` both render).

### 12.3 Fresh independent run log on `114b6f3` (exact counts; Chromium + Firefox, this machine, warm CDN)

| Check | Result |
| --- | --- |
| `npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list` | **54 passed / 0 failed** (27/browser: 13 @file + 13 @http + 1 static) |
| `npx playwright test tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **28 passed / 0 failed**, 0 timeout lines |
| `npx playwright test --project=chromium --project=firefox --reporter=list` (full matrix, default parallelism — clean re-run) | **316 passed / 0 failed**, 0 boot-timeout-class lines |
| security `--repeat-each=5` (clean re-run) | **270 passed / 0 failed** |
| strengthening `--repeat-each=5` | **140 passed / 0 failed** |
| `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2 passed / 0 failed** |
| `npx playwright test --list` | **316 tests in 5 files** |
| `node tests/check-inline-syntax.mjs` / `node --check` | **OK — inline script 1: OK (127,108 chars)** / exit 0 (matches record §9.3) |
| Auditor round-2 probes (`%TEMP%`, deleted): AUD2-01…AUD2-06, both browsers | **12/12 passed**; pre-fix stale-sink leg (AUD2-04 on `8dce39e`) **2/2 passed** (1→2 lines) |
| Control A: `NB_APP_PATH=<byte-exact 8dce39e> … -g "S2-02"` | **4 failed** at spec line 209 (`Expected: 2 / Received: 1`) — load-bearing guard |
| Control B: `NB_APP_PATH=<byte-exact 3b4359f>` full security spec | **38 failed / 16 passed**, **0** boot/selector timeouts, banner printed (47 lines); S2-02 (incl. the new assertions) pre-green 4/4 — classification unchanged |

### 12.4 Scope audit of the remediation pass

`git diff --name-status 5f6a51a..114b6f3`: app, `tests/phase2-security.spec.js`, `playwright.config.js`,
trust model, implementation record §9, QA report §13, cycle log. **No** changes to `package.json`,
`.github`, `tests/helpers.js` (blob-equal), any Phase 1 spec (blob-equal), the pinned plan
(`9941b6b…`) or the rollback fixture (`d0dddc0…`). The app hunks are exactly the three described
(companion-CSS producer, HTML-preview `srcdoc` assembly, sink assignment) plus comments — `new
Function('console','nbVars',…)`, `window.nbVars`, storage keys, `SCHEMA_VERSION`, Studio Bus tokens
appear on **no** diff line. No `.skip`/`.only`/`fixme`/`slow` anywhere (0 matches). Scoped
`git diff --check` exit 0 across the whole chain. Identity table matches record §9.2 exactly: CRLF
169,965 B / `BF87F884…`; LF 165,562 B / `47C0AB35…` (= blob size); 4,404 lines / 4,093 non-blank /
4,403 CRLF pairs; blob `70c1af89…`; working tree clean. The app diff introduces no new issue in my
review: neutralization is applied once per producer call on fresh editor values (no double-application
path), and the CSS-preview and Markdown/export paths are untouched.

### 12.5 Residual and informational register after the amendment

- **QA-P2A-10 (accepted, informational, non-blocking):** stdout emitted by the Pyodide **loader**
  before `loadPyodide()` resolves is no longer attributed to the running cell (measured with the
  double: `LOADER-MSGOut: PY-OK` → `Out: PY-OK`). I assess this as an **acceptable consequence** of
  the AUD-P2A-04 fix I recommended: it is a pure attribution change inside the sandboxed-output
  contract (no boundary reopens — late/loader text was always rendered via `textContent`; nothing
  reaches host markup, storage or exports); the success-path cell output is unaffected; and the
  real Pyodide runtime is blocked/unexercised, so the real-world size of the delta is unmeasured.
  If loader-time console text proves valuable with the real runtime, the alternative shape
  (assign the sink first, clear it in the loader's rejection path) preserves attribution — a
  Phase 3 determinism refinement, not a P2-A obligation.
- **AUD-P2A-05 (accepted, informational):** the Markdown boundary still trusts the host-realm
  `DOMPurify` global; unchanged by design; inherited by **P2-B as a design constraint** (the
  isolated realm must own or verify the sanitizer).
- Carried forward unchanged: P2-B open; HTML-preview `allow-scripts allow-modals allow-forms` with
  no CSP/network limits; `trackErrors` substring allowlists; `NB_APP_PATH` whole-suite redirect
  (banner-verified); CDN availability without SRI attestation; and the new note that the global
  120 s budget lengthens the worst-case surfacing of a genuinely hung test (test-only, accepted).

### 12.6 Blocked items — status unchanged (blocked ≠ passed)

Real Pyodide + matplotlib runtime; WebKit; true CDN-outage behavior; native OS pickers; the real
sql.js path beyond my single-table probe (wasm edge cases). Committed-matrix sql.js/Pyodide coverage
remains double-based, as the trust model now discloses. **G2 remains open by design** — P2-B is a
separate batch; this amendment approves P2-A only.

### 12.7 What this amendment did **not** verify

The real Pyodide loader's own stdout volume (double-only); real-world visual diff of loader-time
attribution; WebKit; network-level CDN outage; sql.js wasm edge cases; pixel-level rendering. The
identity claims of record §9 / report §13 were all independently re-derived rather than trusted.

### 12.8 Amendment identity

| Item | Value |
| --- | --- |
| Chain tip at amendment | `114b6f35afaf86fdb3d548e567b7b614447eed39` (QA re-verification; parent `6eb0a7d`, parent `5f6a51a`) |
| App blob (HEAD and `6eb0a7d` — QA made no app change) | `70c1af89a2164a1ae6ea693cbfdf07a02c301481` ✔ required |
| CRLF checkout | 169,965 bytes / SHA-256 `BF87F88417B1AF67AC0B2B36CDB77CF08FE1303CF17F0AF98A21A2677AAEAF9C` |
| LF-normalized | 165,562 bytes / SHA-256 `47C0AB355161B17F362927FB620751FD31658D1E304C8AD772F7B8374C7288D4` |
| Lines / non-blank / CRLF pairs | 4,404 / 4,093 / 4,403 |
| Control blobs | `8dce39e` → `316ea8a…` (164,908 B) ✔; `3b4359f` → `6ab704b9…` (148,761 B) ✔ |
| Original decision commit | `5f6a51a07919af2751f6cf530fbb0d0421b1b6d2` (amended by this section, not rewritten) |

---

*End of decision (amended). P2-A: **APPROVE**. G2 is **not** declared. P2-B remains a separate,
open batch; AUD-P2A-05 and QA-P2A-10 are accepted informational residuals carried to it.*
