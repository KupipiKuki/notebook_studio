# Notebook Studio — Phase 2 P2-A Implementation Record

Coder batch: **Phase 2 P2-A — passive render/export trust boundaries** (N02, N03, N12, N14 +
HTML-preview resize-message bounds). N01 (JavaScript execution realm) is P2-B and was **not**
touched. Spec: `docs/remediation/Notebook_Studio_Phase2A_Handoff.md` (binding). Trust contract:
`docs/security/Notebook_Studio_Trust_Model.md`. Governing plan:
`notebook_studio_remediation_plan.md` §5 Phase 2 / G2 and §12 (unmodified).
Started from `wp/phase1` at `3b4359f2e2712b5d6b69813fb81a72125fe95ae3` (clean tree; the P2-A
handoff document and `docs/security/` were untracked inputs and are committed with this batch).

Status: **implementation complete, all rows green on the coder-measured matrix — pending
independent QA/QC and auditor decision (G2 not closed). The coder does not self-approve.**
**Remediation note (December 2, 2026):** QA/QC reviewed commit `d88e1f9` with verdict
**PASS WITH FINDINGS** (`docs/audit/Notebook_Studio_Phase2A_QAQC.md`). The remediation pass for
QA-P2A-01/-02/-05/-06/-08 is recorded in **§8** below; the identity in §1 now applies only to
the reviewed batch (`d88e1f9`), not to the current HEAD.

## 1. Commits, environment, and application identity

| Item | Value |
| --- | --- |
| Repository / branch | `C:\Git\notebook_studio`, branch `wp/phase1` (nothing pushed, merged, reset, cleaned, stashed or switched) |
| Starting HEAD | `3b4359f2e2712b5d6b69813fb81a72125fe95ae3` (Phase 1 follow-up, G1 approved) |
| Starting app blob | `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` (verified against the cycle log before the first edit) |
| This batch | one commit (app + tests + helpers + docs, including the previously untracked handoff and trust model) |
| Final application blob | `587d13076cd20ee21a00f1bdbcdad1511938464c` |
| Final application (CRLF checkout) | 168,835 bytes / SHA-256 `7d3e47b06f363952896f7067e9493427c7e2bbf5fd5efbd4504782e3a0ba3bd1` |
| Final application (LF-normalized) | 164,448 bytes / SHA-256 `00618a38cf4c53bb9a0c68c4588c2946e3a042a4a926c58fcf03a26d622b6635` |
| Line counts | 4,388 total lines (`Get-Content … .Count`); 4,077 non-blank lines (`Measure-Object -Line`, the Phase 1 convention); 4,387 CRLF pairs |
| Node / Playwright | Node v24.20.0; Playwright 1.65.1 (bundled Chromium 159 + Firefox 159) |
| Negative-control app | byte-exact `3b4359f` app extracted to `%TEMP%\nb-prefix.html`, `git hash-object` = `6ab704b9…` = `git rev-parse 3b4359f:scripts/notebook-studio.html` (verified) |

`git diff --check` scoped to `scripts/ tests/ playwright.config.js package.json .github`:
**clean** (exit 0; only the benign autocrlf warning for `tests/helpers.js`). The pinned plan and
`tests/fixtures/rollback-baseline.html` are byte-unmodified. No prior audit/QA report modified.

## 2. Change register (finding → file/function → behavior)

All application changes are inside the single file `scripts/notebook-studio.html` (IIFE closed,
no new `window.*` hooks, no new dependency, no build step).

| Finding | Root cause (starting HEAD) | Fix | Behavior after |
| --- | --- | --- | --- |
| **N02** | `executeCss` wrote a host `<style>` + the raw cell source into `outputEl.innerHTML` — CSS cells styled the host application (status bar, toast, page background) | `executeCss(code, ctx)` now only produces `{ type: 'css', code }`; the renderer (`buildCssPreviewFrame`) puts the CSS inside `iframe.css-preview-frame` with `sandbox=""` (no scripts/forms/popups/navigation/same-origin), a CSP `<meta>` (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; form-action 'none'; base-uri 'none'`), a `</style`-neutralized CSS copy and a fixed sample target box; fixed display height, no resize script | CSS never reaches the host document; the preview is re-created (from the transient model) on tab switch/reopen |
| **N03** | `runCell` snapshotted `cell.output = outputEl.innerHTML`; `renderCells` restored raw HTML; `exportHtml` embedded `cell.output` raw; `exportJson` stringified the whole notebook incl. transients | New transient `cell.outputModel = { blocks: Block[] }` (§2 union of the handoff): producers build blocks from data they already own (`createOutputContext` with `append`/`add`); one renderer `renderOutputBlock`/`renderOutputBlocks` is used live and on restore (DOM APIs + `textContent`; the only `innerHTML` writes are clearing the box and sanitized Markdown). `renderCells` restores via `renderOutputBlocks(..., live=false)`. `createCell` seeds `outputModel: null`. Clear-output paths set `outputModel = null`. `saveState`/`exportJson`/native `.nb` serialization share `toPersistedCell` | No rendered HTML is ever snapshotted, restored, persisted, imported or exported. HTML previews are **not** auto-restored: the renderer shows the placeholder `HTML preview not restored. Run the cell to preview.` (documented compatibility change); CSS previews are re-created |
| **N12** | `executeMarkdown` inserted `marked` output raw when `DOMPurify` was undefined | Fail-closed `sanitizeMarkdownHtml()` (DOMPurify with `FORBID_TAGS` style/link/meta/base/iframe/object/embed/form/input/button/textarea/select/option, `FORBID_ATTR` style/srcdoc, `ALLOW_DATA_ATTR: false`) used at **production**, **restore** and **export**; `executeMarkdown` throws before rendering when `marked`/`DOMPurify` is missing or the sanitizer returns `null` → `Markdown output withheld: …` error line + escaped source (`raw` block) + error-log entry; the renderer re-sanitizes on restore and falls back to the same fail-closed rendering | No unsanitized Markdown HTML can enter the host document under any load/restore path |
| **N14** | `renderErrorLogUI` built rows with interpolated `onclick="copyErrorText('…')"` / `onclick="dismissError('…')"` strings; `window.copyErrorText`/`window.dismissError` exposed globals | Rows are built with `createElement`/`textContent` (time, source, message, `×N` pill, snippet, buttons); source class token sanitized (`[^a-z0-9_-]` stripped, fallback `general`); buttons carry `data-error-action`/`data-error-id` only; one delegated `click` listener on `#errorLogList` dispatches to internal `copyErrorText`/`dismissError`; the `window.*` globals are removed | Log messages can no longer break out into handlers or markup; merge behavior, 50-entry cap, empty state and scroll-to-bottom unchanged |
| **Resize** | `message` handler checked `type` and `source` but accepted any numeric height | Handoff §7.2 handler verbatim: only a matching `iframe.html-preview-frame` content window and a finite `height` in `[0, 20000]` are accepted; display height clamped to ≥ 120 px | `NaN`/`Infinity`/negative/string/over-20000 heights and non-iframe sources are ignored |

Engine/UI compatibility (executors produce the same visible output through the context):
`executeJavaScript` (unchanged execution semantics — same `new Function('console','nbVars',…)`,
same `window.nbVars`, same inspector call in `finally`), `executePython` (`activeExecutingCellOutput`
renamed to `activeOutputSink`, now an `{append, add}` sink; Pyodide stdout/stderr/`Out:`/matplotlib
paths produce `line`/`plot` blocks), `executeSql` (tables as `table` blocks, `NULL` mapping
unchanged), `executeJson`/`executeYaml` (`formatted` blocks; parse errors are now `output-error`
lines instead of an innerHTML error div — visual parity, same log entries), `executeMarkdown`
(double-click-to-edit and hide-editor behavior preserved; hide only after successful render).

## 3. Compatibility changes (user-visible, per the handoff)

1. **HTML previews are not re-created on tab switch / reopen / import.** The cell shows
   `HTML preview not restored. Run the cell to preview.` The user runs the cell again. This is the
   documented P2-A compatibility change (handoff preamble and trust model §3 rule 3).
2. **CSS preview is isolated.** The note text changes from "Any HTML cell in this notebook will
   automatically apply these styles" to "Preview is isolated; it does not style this page." The
   preview is a fixed-height sandboxed iframe with a CSP instead of live page styling.
3. **JSON/YAML parse errors** render as `output-error` text lines (`JSON Parse Error: …`) instead
   of the previous innerHTML error div — same message text and same error-log entry.
4. **JSON export shape** is now exactly `{id, name, cells: [{id, type, language, content,
   executionCount}]}` (previously the whole in-memory notebook including transient fields).
5. **`.nb`/native-save download bytes**: transient fields (`output` HTML previously,
   `outputModel`/`lastExecutionTime` now) are no longer serialized. This was **required** by the
   binding constraint "outputModel is never persisted" — the native save flow (pickers, handle
   binding, toasts, error paths, F1 semantics) is unchanged, and the import path
   (`normalizeCellRaw`) already dropped these fields on load, so round-trip semantics are
   unchanged. Recorded here because the handoff listed "native save/open flows" as unchanged
   scope; the change is the serialization mapping only (`persistedNotebookJson`).
6. **Re-opened saved HTML files / storage from older sessions**: `cell.output` values in stored or
   imported payloads are ignored (fresh cells have no `output`/`outputModel`); rendered output
   appears after the next run.

## 4. Test inventory

New file `tests/phase2-security.spec.js` (13 rows per origin × 2 origins + 1 origin-independent
static row = 27 rows per browser; 54 rows across Chromium + Firefox). `tests/helpers.js` gained:

- `NB_APP_PATH` env override for the app path (default unchanged) — used only by the §8.4
  negative control; affects the file URL and the loopback HTTP server alike.
- `installSqlDouble` (labeled **API-boundary double: fake sql.js engine, renderer-path only**) —
  routes `**/sql-wasm.js` to a fake `window.initSqlJs` whose `Database.exec` returns a fixed
  result set including a `NULL` cell.
- `installPyodideDouble` + `TEST_PNG_B64` (labeled **API-boundary double: fake Pyodide runtime,
  renderer-path only**) — fakes `window.loadPyodide` with stdout/stderr capture, a `PY-RESULT`
  return and a 1×1 PNG for the matplotlib capture script.
- `trackErrors(page, origin, extraAllow)` — additive optional third parameter for deliberate
  broken-resource console noise (`<img src=x>` payloads); existing callers unchanged.
- `seedStorage` now runs only in the top document — Playwright init scripts also execute inside
  the (opaque-origin, sandboxed) preview iframes, where `localStorage` access throws. No phase 1
  behavior changed (the app page is always top-level).

No existing test was skipped, weakened, deleted or edited. Phase 1 specs pass unchanged.

| Row | Covers | Status post-fix (both browsers × both origins unless noted) |
| --- | --- | --- |
| S2-01 | N02 CSS isolation + tab-switch re-creation | Pass |
| S2-02 | N02/N03 HTML sandbox + companion CSS inside iframe only | Pass |
| S2-03 | N12 Markdown sanitization | Pass |
| S2-04 / S2-04b | N12 fail-closed production / restore | Pass |
| S2-05 | N03 HTML placeholder restore; CSS re-created | Pass |
| S2-06 | N03 static/inert HTML export | Pass |
| S2-07 | N03 JSON export persisted fields only; no output persistence | Pass |
| S2-08 | N14 error-log breakout payload inert; data-* events | Pass |
| S2-09 | resize bounds + source match | Pass |
| S2-10 | compatibility render/restore matrix (HTML = placeholder) | Pass |
| S2-11a / S2-11b | SQL / Pyodide renderer-path doubles (labeled) | Pass |
| S2-12 | static source guard (single row per browser, reads `h.APP_PATH`) | Pass |

## 5. Evidence

All runs from `C:\Git\notebook_studio`, `--reporter=list`, fresh contexts, synthetic fixtures
only, no real browser storage touched.

| Check | Command | Result |
| --- | --- | --- |
| Security matrix | `npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox` | **54 passed / 0 failed** (chromium 27: 13 @file + 13 @http + 1 static; firefox 27: same) |
| Full regression matrix | `npx playwright test --project=chromium --project=firefox` | **288 passed / 0 failed** (144 per browser: phase1-persistence + phase1-import + phase1-rollback + phase2-security) |
| Stability | `npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --repeat-each=5` | **270 passed / 0 failed**, no skips |
| Rollback compatibility | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox` | **2 passed** |
| Test inventory | `npx playwright test --list` | Total: **288 tests in 4 files** (234 pre-batch + 54 new) |
| Inline script syntax | `node tests/check-inline-syntax.mjs` + `node --check` | **OK** — inline script 1: OK (125,986 chars) |

Negative control (pre-fix app, byte-exact `3b4359f` copy via `NB_APP_PATH`, handoff §8.2):

| Browsers/origins | Failed rows | Passed rows (regression guards) |
| --- | --- | --- |
| chromium + firefox × file + http | **38 failed**: S2-01, S2-04, S2-04b, S2-05, S2-06, S2-07, S2-08, S2-09, S2-10, S2-12 — each on **all 4** browser/origin combinations (S2-12 on both browsers) | **16 passed**: S2-02 (HTML sandbox already correct pre-fix), S2-03 (default DOMPurify path), S2-11a, S2-11b (innerHTML snapshot restore) |

This matches the handoff's expected pre-fix failure list (S2-01/04/05/06/07/08/09/12) plus
S2-04b (restore re-sanitization, in S2-04's scope) and S2-10 (documented HTML-placeholder
behavior change). No test was altered to make the pre-fix run green.

Extraction pitfall (recorded for QA): the handoff §8.2 PowerShell pipeline
(`git show … | Set-Content -Encoding utf8`) re-decodes git output through the console codepage
and produces a **corrupted** app file (145,237 vs 148,761 bytes) that does not boot — with that
file all 54 rows fail on `waitForSelector` timeouts, which is *not* a valid negative control.
The control above used byte-exact extraction (`cmd /c "git show … > file"`) verified by
`git hash-object` == `git rev-parse 3b4359f:scripts/notebook-studio.html`.

## 6. Residual notes / risks for QA and the auditor

1. **P2-B is open by design.** JavaScript cells still execute in the page realm
   (`new Function`, `window.nbVars`, inspector unchanged); S2 rows make no claim about N01.
2. **Sandboxed HTML previews can still load network resources** (no network-denying CSP) and have
   no resource limits — explicit non-guarantee in the trust model.
3. **`allow-same-origin` absence is enforced by the HTML iframe only** (`sandbox` attribute
   string, S2-02/S2-12); the CSS iframe uses the stronger empty sandbox with a CSP meta.
   CSP meta enforcement inside a `sandbox=""` srcdoc iframe was verified behaviorally
   (S2-01 asserts the CSP text and that the host stays unstyled); the auditor may want to probe
   deeper CSP enforcement manually.
4. **Broken-resource console noise** from the `onerror` test payloads (`<img src=x>`) is allowed
   via the additive `extraAllow` parameter of `trackErrors` in S2-03/S2-06 — the allowances are
   substring filters for resource-load failures only, not for app errors; the parameter is
   additive and phase 1 callers are unchanged.
5. **`marked`/`DOMPurify` load from CDNs**; if a CDN fails at runtime the Markdown path now fails
   closed (error + escaped source) instead of degrading insecurely. CDN availability itself
   remains outside automated control.
6. **S2-09 MessageEvent construction**: Firefox refuses `MessageEventInit.source` for an
   opaque-origin WindowProxy; the test defines the readonly `source` on the event instance
   (equivalent semantics, verified on both browsers). The app handler is unchanged and still
   compares `contentWindow === e.source`.
7. **Stability flake observed and addressed**: one `--repeat-each=5` run had two firefox
   `page.goto` 30 s load timeouts (parallel CDN load, before any app logic). The spec now uses
   `page.goto(appUrl, { timeout: 60000 })`; the recorded stability run is 270/270 with the final
   spec.
8. **Per-test timeouts** remain at the config default (30 s) except the widened `page.goto`.

## 7. Definition-of-done self-check (P2-A)

- N02 — CSS never reaches the host document (S2-01, S2-02, S2-05): ✅
- N03 — no HTML snapshot; `outputModel` transient; DOM-API restore; HTML placeholder; static/inert
  exports; persisted-fields-only JSON export (S2-05..S2-07, S2-10, S2-12): ✅
- N12 — fail-closed Markdown at production, restore and export (S2-03, S2-04, S2-04b): ✅
- N14 — data-only error log rows, delegated events, no `window.*` exposure (S2-08, S2-12): ✅
- Resize bounds + source match (S2-09): ✅
- Full existing matrix green, stability green, negative control demonstrates the targeted
  pre-fix failures, no test skipped or weakened: ✅
- No new dependency / storage-key / schemaVersion / Studio-Bus change; no output persistence; no
  P2-B work: ✅

Acceptance is **not** declared by the coder. Independent QA/QC
(`docs/audit/Notebook_Studio_Phase2A_QAQC.md`, to be created by QA) and the independent auditor
decision (`docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md`) must precede closing G2.

## 8. Remediation pass — QA/QC findings for `d88e1f9` (December 2, 2026)

QA/QC verdict on the batch: **PASS WITH FINDINGS** (`docs/audit/Notebook_Studio_Phase2A_QAQC.md`,
QA commit `5024106`). This coder pass remediates the open findings on `wp/phase1`; it does **not**
edit the QA report or the QA strengthening spec, and does not touch the pinned plan or the rollback
fixture. QA-P2A-03/-04 were already resolved by QA's test-only timeout fix
(`test.setTimeout(120000)` in `tests/phase2-security.spec.js`), which is kept unchanged.

### 8.1 Change register (QA finding → fix)

| Finding | Severity | Fix |
| --- | --- | --- |
| **QA-P2A-01** (CSS preview does not apply the cell's CSS; cell CSS parsed as body text/markup) | Medium | `buildCssPreviewFrame()` now places the neutralized cell CSS as a **second `<style>` element in the preview `<head>`** (chrome `<style>` first, cell CSS `<style>` second, both before `</head>`); the sample box carries a stable `id="css-preview-sample"`. The existing `neutralizeStyleEnd()` `</style` neutralization is the only breakout vector out of a `<style>` raw-text element in HTML parsing, so cell text can never become preview markup or body text. `sandbox=""` and the CSP meta are unchanged. The preview now actually applies the stylesheet (verified at runtime), the caption is true again, and the injected `<script>`/`<img onerror>` payload stays inert CSS text — no elements, no blocked-script console noise. |
| **QA-P2A-02** (trust-model / record wording) | Low | Resolved by the QA-P2A-01 fix: the trust model §3 rule 1 ("a CSS cell's `<style>` lives only inside its preview iframe") and the record §2 N02 row are now accurate — the `<style>` is real, applied inside the sandboxed iframe only. Trust-model wording tightened in this pass (see §8.4). |
| **QA-P2A-05** (DOMPurify 3.0.9 pin predates later mXSS hardening) | Informational | **Bumped to `dompurify/3.5.1`** (latest 3.x on the same cdnjs path; same `DOMPurify.sanitize` API; no new dependency — a CDN version pin change only). Kept because every gate stayed green with 3.5.1: the QA 20-payload battery (QA-S2-02, including the `<math><mtext><table><mglyph><style>` mXSS payload), all fail-closed rows (S2-04/S2-04b/QA-S2-01), the full security matrix, the full regression matrix and the stability runs (§8.3). `marked` 12.0.2 is unchanged. |
| **QA-P2A-06** (`NB_APP_PATH` redirect is silent) | Low | `tests/helpers.js` now emits an unmistakable `console.warn` at module load — `[nb-test-helpers] NB_APP_PATH override ACTIVE — every spec in this run targets: <resolved path>` — whenever the variable is set. Default (unset) behavior is unchanged and silent; the negative-control workflow is unaffected. |
| **QA-P2A-08** (S2-07's whole-download `'output'` substring ban) | Low | Removed the brittle substring bans (download **and** storage); S2-07 now asserts the exact persisted key set **plus explicit key-level transience** (`output`, `outputModel`, `lastExecutionTime`, `isEditingMd` absent on every cell in the download and in `np_notebook_state`, `schemaVersion === 1`). No assertion weakened — the key-set assertions are strictly stronger than the substring check they replace. |
| QA-P2A-03 / QA-P2A-04 | Low | No coder action — QA's `test.setTimeout(120000)` fix in `tests/phase2-security.spec.js` is kept as agreed. |
| QA-P2A-07 (`trackErrors` substring allowlists) | Informational | No change (accepted residual). The strengthened S2-01 runs with the plain `trackErrors(page, origin)` and `expectNone()` — no allowlist (it never had one; QA-P2A-09 correction): because the CSS payload is no longer parsed as preview markup, the row produces no resource-load noise that would need an allowance. |

Test changes are confined to `tests/phase2-security.spec.js` (S2-01 strengthened, S2-07 key-level)
and `tests/helpers.js` (override banner). **S2-01 strengthening** (per the remediation brief):
the CSS cell now also carries `#css-preview-sample` rules plus a `<script>`/`<img onerror>`
payload, and the row asserts **inside the preview**: the sample target's computed `color`
(`rgb(1, 2, 3)`) and `font-style` (`italic`) reflect the cell CSS, the preview body background is
the cell's `rgb(255, 0, 0)` rule, there are exactly two `<style>` elements in the preview `<head>`
(chrome + cell CSS, the second containing the payload text), the CSS source appears **nowhere** as
body text, `doc.body.children` is exactly `DIV#css-preview-sample`, and the preview document has
**0** `script`/`img`/`iframe`/`object`/`embed` elements with `__s2xss` undefined in the preview
window. All original host-isolation assertions (no host red background, toast not hidden, no host
`<style>` with the markers, `sandbox=""`, CSP text, re-creation after tab switch) are kept.

### 8.2 App identity after the remediation pass

| Item | Value |
| --- | --- |
| Commit | see below (`git log` on `wp/phase1`); parent `5024106` (QA/QC review) |
| Application blob (`git rev-parse HEAD:scripts/notebook-studio.html`) | `316ea8aeb03f25ae45b2628e08bf833733ee73f7` |
| CRLF checkout | 169,302 bytes / SHA-256 `3e20728908c1e3409ef23ee65f8dc81352699022e64179cefdc2e64bfad036fc` |
| LF-normalized | 164,908 bytes / SHA-256 `e25ffa99601a553c8221d2d5e9fd165115f1407423c87608d9bbb5848c58deca` |
| Line counts | 4,395 lines (`Get-Content … .Count`); 4,084 non-blank (`Measure-Object -Line`); 4,394 CRLF pairs |
| `git diff --check` (scripts/tests/config/CI) | exit 0 (clean; benign autocrlf notices only) |
| Negative-control blob (`3b4359f`) | unchanged: `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` (148,761 bytes, `git hash-object` verified) |

### 8.3 Re-run evidence (all with the remediated app, `--reporter=list`)

| Check | Result |
| --- | --- |
| Security spec (incl. strengthened S2-01) | **54 passed / 0 failed** — chromium 27 (13 @file + 13 @http + 1 static), firefox 27 (same) |
| QA strengthening spec | **28 passed / 0 failed** — 7 rows × 2 origins × 2 browsers; includes QA-S2-02's 20-payload sanitizer battery on DOMPurify 3.5.1 |
| Full regression matrix | **316 passed / 0 failed** — chromium 158, firefox 158 |
| Stability (security, `--repeat-each=5`) | **270 passed / 0 failed** |
| Stability (QA strengthening, `--repeat-each=5`) | **140 passed / 0 failed** (28 × 5) |
| Rollback compatibility | **2 passed / 0 failed** |
| Test inventory (`--list`) | **316 tests in 5 files** |
| Inline script syntax | **OK** — inline script 1: OK (126,451 chars); `node --check` exit 0 |
| Negative control (byte-exact `3b4359f` via `NB_APP_PATH`, `cmd /c` extraction, `git hash-object` == `6ab704b9…` verified) | **38 failed / 16 passed** — unchanged from the pre-remediation classification (§5 of the QA report): the same 10 rows fail on all 4 combinations + S2-12 per browser; S2-02/03/11a/11b pass pre-fix. The QA-P2A-06 banner is visible during the override run and absent without it. |

### 8.4 Trust-model wording update (QA-P2A-02)

`docs/security/Notebook_Studio_Trust_Model.md` §3 rule 1 now states explicitly that the CSS
preview's `<style>` element lives in the preview `<head>` and is applied inside the sandboxed
iframe only — accurate as of this pass. The DOMPurify version note (3.5.1) is reflected in §3
rule 2's context (the fail-closed sanitizer) via the record; the trust model itself is
version-agnostic about the CDN dependency.

### 8.5 Residual notes carried forward (unchanged)

P2-B open (JavaScript execution in the page realm); HTML previews have no network-denying CSP or
resource limits; real sql.js/Pyodide paths remain blocked (doubles only); WebKit outside the
committed matrix; `trackErrors` allowlists are substring filters (QA-P2A-07, accepted); CDN
availability is environmental. Acceptance remains with QA and the independent auditor.

## 9. Remediation pass — auditor findings for the P2-A chain (December 2, 2026)

Independent auditor decision: **APPROVE WITH FINDINGS**
(`docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md`, commit `5f6a51a`, HEAD reviewed
`8dce39e`). This coder pass remediates the actionable findings on `wp/phase1`; the pinned plan,
rollback fixture, QA report(s) and the auditor decision are not modified.

### 9.1 Change register (auditor finding → fix)

| Finding | Severity | Fix |
| --- | --- | --- |
| **AUD-P2A-01** (HTML preview merges companion CSS into the chrome stylesheet and loses the `html, body` reset) | Low | `executeHtml` now neutralizes **only the user's CSS text** (`neutralizeStyleEnd(cssVal)`) before wrapping it; `buildHtmlPreviewFrame` no longer re-neutralizes the whole companion string, so the app's `\n<style>\n…\n</style>\n` wrappers stay intact. The preview `<head>` again holds one companion `<style>` per CSS cell **plus** the chrome `<style>`, and the html/body reset (`margin: 0`, white background, `overflow: hidden`) applies. The `</style` breakout protection is preserved — the user CSS is still neutralized, now at the producer; the CSS-cell preview path (`buildCssPreviewFrame`) is byte-unchanged. **Regression coverage:** S2-02 (real HTML+CSS cell pair) now asserts inside the preview `head style` count = 2 and the body computes `margin: 0px` / `background-color: rgb(255, 255, 255)` / `overflow: hidden`. Verified load-bearing: the row fails **4/4** (chromium+firefox × file+http) against the pre-fix app (`8dce39e`, blob `316ea8ae…`, byte-exact via `NB_APP_PATH`, first failure at the head-styles assertion) and passes 4/4 on the remediated app. The assertions also pass on `3b4359f` (the reset was intact pre-P2-A), so S2-02 stays a pre-green regression guard and the negative-control classification is unchanged (38/16, §9.3). |
| **AUD-P2A-02** (trust-model status line cites the stale pre-remediation blob) | Low | `docs/security/Notebook_Studio_Trust_Model.md` status line now cites the current app blob (§9.2 below), notes the remediation pass (this commit), and discloses the engine-path reality of the committed matrix: SQL and Python renderer paths are validated with **labeled engine doubles**; the **real** sql.js path was separately probed green by the auditor (decision §9) but is not exercised by the committed matrix, and the **real** Pyodide/matplotlib path remains **blocked** (≈12 MB CDN runtime never exercised). |
| **AUD-P2A-03** (30 s boot budget broke Phase 1 / QA-strengthening runs under CDN latency) | Low | `playwright.config.js` now sets `timeout: 120000` globally (test-only; no assertion change). QA-P2A-04's `test.setTimeout(120000)` in `tests/phase2-security.spec.js` is kept (it now matches the config). Full matrix re-run at **default parallelism**: no 30 s boot-timeout class remains (§9.3). |
| **AUD-P2A-04** (`activeOutputSink` leak when `getPyodide()` rejects) | Informational | Fixed as suggested (trivial): `executePython` awaits `getPyodide()` first and assigns `activeOutputSink = ctx` only after the loader resolves, inside the existing try/finally — a rejected load can no longer leave a stale sink. No success-path behavior change; no new test (per the remediation brief). |
| **AUD-P2A-05** (Markdown boundary trusts the host-realm `DOMPurify` global) | Informational | **Not changed** — documented P2-A threat model (JS realm attacker out of scope until P2-B). Recorded for **P2-B as a design constraint**: the isolated runtime realm must own or verify the sanitizer; `renderOutputBlock`/`exportOutputBlockHtml` feed `sanitizeMarkdownHtml` output into `innerHTML`, which a compromised in-page DOMPurify could subvert. |

### 9.2 App identity after the auditor remediation

| Item | Value |
| --- | --- |
| Commit | this commit on `wp/phase1` (parent `5f6a51a`, the auditor decision); HEAD before it: `8dce39e5ca55ce0e16d2839e01e868ea1f14c7fc` |
| Application blob (`git rev-parse HEAD:scripts/notebook-studio.html`) | `70c1af89a2164a1ae6ea693cbfdf07a02c301481` |
| CRLF checkout | 169,965 bytes / SHA-256 `bf87f88417b1af67ac0b2b36cdb77cf08fe1303cf17f0af98a21a2677aaeaf9c` |
| LF-normalized | 165,562 bytes / SHA-256 `47c0ab355161b17f362927fb620751fd31658d1e304c8ad772f7b8374c7288d4` |
| Line counts | 4,404 lines (`Get-Content … .Count`); 4,093 non-blank (`Measure-Object -Line`); 4,403 CRLF pairs |
| `git diff --check` (scripts/tests/config/CI) | exit 0 (clean; benign autocrlf notices only) |
| Negative-control blob (`3b4359f`) | unchanged: `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` (148,761 bytes, `git hash-object` verified equal to `git rev-parse 3b4359f:scripts/notebook-studio.html`) |

### 9.3 Re-run evidence (remediated app, `--reporter=list`, default parallelism)

| Check | Result |
| --- | --- |
| Security spec (incl. the new AUD-P2A-01 regression assertions in S2-02) | **54 passed / 0 failed** — chromium 27 (13 @file + 13 @http + 1 static), firefox 27 (same) |
| QA strengthening spec | **28 passed / 0 failed** (7 rows × 2 origins × 2 browsers) |
| Full regression matrix (default parallelism — the AUD-P2A-03 point) | **316 passed / 0 failed** — chromium 158, firefox 158; **no boot-timeout class remains** |
| Stability — security `--repeat-each=5` | **270 passed / 0 failed** |
| Stability — QA strengthening `--repeat-each=5` | **140 passed / 0 failed** |
| Rollback compatibility | **2 passed / 0 failed** |
| Test inventory (`--list`) | **316 tests in 5 files** |
| Inline script syntax | **OK** — inline script 1: OK (127,108 chars); `node --check` exit 0 |
| Negative control (byte-exact `3b4359f` via `NB_APP_PATH`, `cmd /c` extraction, hash verified) | **38 failed / 16 passed** — classification identical to auditor §3 Control B; every failure a fast property assertion, **zero** boot/selector timeouts |

### 9.4 Residuals carried forward

Unchanged from auditor §8, plus: the committed matrix still exercises the real sql.js/Pyodide
engines only through labeled doubles (real sql.js separately probed green by the auditor; real
Pyodide remains blocked); CDN integrity (SRI) remains unattested; AUD-P2A-05 is inherited by
P2-B as a design constraint. Acceptance is not declared by the coder; QA re-verifies and the
auditor amends the decision.
