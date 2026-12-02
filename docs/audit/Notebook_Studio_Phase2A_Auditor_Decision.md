# Notebook Studio — Phase 2 P2-A independent auditor decision

Auditor: independent (spawned reviewer, not the coder, not QA/QC).
Date: 2026-12-02. Branch `wp/phase1`, HEAD at review `8dce39e5ca55ce0e16d2839e01e868ea1f14c7fc`.
Subject: the P2-A chain `3b4359f` (approved Phase 1 follow-up) → `d88e1f9` (implementation) →
`5024106` (QA report + strengthening) → `de7f3d4` (QA-P2A-01 remediation + DOMPurify 3.5.1) →
`f40514c` (QA re-verification) → `8dce39e` (QA-P2A-09 doc correction).
Binding spec: `docs/remediation/Notebook_Studio_Phase2A_Handoff.md`. Trust contract:
`docs/security/Notebook_Studio_Trust_Model.md`. Plan: `notebook_studio_remediation_plan.md`
§5 Phase 2 / G2 and §12 (both verified byte-unmodified across the chain).

This decision covers **P2-A only**. It does **not** close G2 and does not cover P2-B.

---

## 1. DECISION: APPROVE WITH FINDINGS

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

*End of decision. P2-A: **APPROVE WITH FINDINGS** (AUD-P2A-01..05; none blocking). G2 is not
declared. P2-B remains a separate, open batch.*
