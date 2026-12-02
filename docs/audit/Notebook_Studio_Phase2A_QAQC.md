# Notebook Studio — Phase 2 P2-A QA/QC report (independent review)

Reviewer: QA/QC (independent of the coder batch), branch `wp/phase1`, December 2, 2026.
Subject of review: coder commit `d88e1f9` ("Phase 2 P2-A: passive render/export trust boundaries")
on top of `3b4359f`. Binding spec: `docs/remediation/Notebook_Studio_Phase2A_Handoff.md`.
Trust contract: `docs/security/Notebook_Studio_Trust_Model.md`. Plan: `notebook_studio_remediation_plan.md`
§5 Phase 2 / G2 and §12 (**not modified**).

The auditor decision (`docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md`) is **not** created
here, and G2 is **not** declared by this report.

---

## 1. Verdict

**PASS WITH FINDINGS.**

Every finding the batch was chartered to close (N02, N03, N12, N14, HTML-preview resize bounds) is
closed **in the implementation**, not only in the tests — this was re-derived by reading the app
source and by independent runtime probes, not by trusting the coder's report or the green matrix.

One medium functional defect (**QA-P2A-01**: the CSS preview iframe does not actually apply the
cell's CSS) and one low-severity harness/evidence defect (**QA-P2A-03** / **QA-P2A-04**:
stability evidence not reproducible, test-only fix applied by QA) are open. Neither reopens a
security boundary: the CSS still never reaches the host document, and the preview remains
`sandbox=""` + CSP.

Recommended disposition before the auditor's decision: the coder should fix QA-P2A-01 and correct
the wording noted in §7.2; QA-P2A-04 is already fixed (test-only) by this review and is committed
with this report.

---

## 2. What was actually reviewed (scope of this report)

| Area | Result |
| --- | --- |
| N02 — CSS injected into the host document | **Closed** (source + runtime probe + matrix) |
| N03 — rendered output snapshotted / restored / exported as active content | **Closed** |
| N12 — conditional Markdown sanitization | **Closed** (fail-closed at production, restore and export) |
| N14 — error-log markup injection | **Closed** |
| HTML-preview resize-message bounds | **Closed** (source matches handoff §7.2 verbatim) |
| Transient output model (`outputModel` / `output` / `lastExecutionTime` / `isEditingMd`) | **Confirmed transient** |
| `.nb` native-save serialization change | **Correct and round-trip safe** |
| CSS preview applies the cell's CSS (handoff §4 intent) | **Not implemented — QA-P2A-01** |
| No P2-B work / no storage-key / schema / Studio-Bus / output-persistence change | **Confirmed** |
| DOMPurify configuration bypass surface | **No bypass found** in a 20-payload battery |
| Export inertness (`exportHtml`) / persisted-fields-only (`exportJson`) | **Confirmed** |
| Error log: `textContent` rows, delegated `data-*` events, copy/dismiss | **Confirmed** |
| Test quality (no skips, no overfit, doubles, `NB_APP_PATH` override) | **Acceptable with 3 notes** (§6) |
| CSS-cell markup inside the CSS preview is parsed as HTML (inert) | **Residual risk — QA-P2A-01** |

---

## 3. Per-S2-row verdicts and evidence

All rows were re-run by QA (see §8). "Green" means: passed on Chromium **and** Firefox, on
`file://` **and** loopback HTTP, and the assertion was independently re-derived from the source.

| Row | Finding | Verdict | Independent evidence (beyond the row's own assertions) |
| --- | --- | --- | --- |
| **S2-01** | N02 CSS isolation + tab-switch re-creation | **PASS** | Source: `executeCss` only emits `{type:'css',code}`; `buildCssPreviewFrame` creates `iframe.css-preview-frame` with `iframe.sandbox = ''` and a CSP `<meta>` (`default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; form-action 'none'; base-uri 'none'`). Runtime probe (QA probe, both browsers): after running a CSS cell the host document contains **exactly one** `<style>` (the app's own theme sheet) and no occurrence of the cell CSS; `window.__cssxss` (payload injected into the CSS cell) is `undefined`; the CSS source appears nowhere in the host DOM. Re-creation after tab switch confirmed. **Caveat:** the row's assertion set is satisfied by the CSS merely appearing in the `srcdoc` *string* — it does not prove the CSS is *applied* inside the preview (see QA-P2A-01). |
| **S2-02** | N02/N03 HTML sandbox + companion CSS confinement | **PASS** | Runtime probe (both browsers): companion CSS **is** applied inside the preview frame (`#m` computed color `rgb(7, 7, 7)` for `.probe-target { color: rgb(7,7,7) }`), while the host has no `#html-marker`, host `--css-marker` is empty, and `window.__pwned` is `undefined`. Source: `iframe.sandbox = 'allow-scripts allow-modals allow-forms'`; the string `allow-same-origin` appears **nowhere** in the app (grep). The HTML cell's own source is inserted into the sandboxed `srcdoc` by design. |
| **S2-03** | N12 Markdown sanitization | **PASS** *(pre-green regression guard)* | Row is a regression guard, not evidence of the fix (it also passes on the pre-fix app). QA-S2-02 adds a 20-payload battery (entities, `style` attributes, `iframe`/`object`/`embed`, `javascript:` URLs, `data:` URLs, `svg`/`math`/`mglyph` mXSS nesting, `noscript`, `template`, `textarea`, `details`, `autofocus`, `base`, `meta`, `link`, `style`): **0** script elements, **0** `on*` attributes, **0** `javascript:` URLs, **0** `style` attributes, **0** `<style>` elements, **0** `data-*` attributes, **0** form controls, **0** `meta`/`base`/`link`, and `window.__mdxss` `undefined`. DOMPurify 3.0.9 loaded from the CDN is the version in use (verified at runtime). |
| **S2-04** | N12 fail-closed production | **PASS** | Source: `executeMarkdown` throws before rendering when `marked`/`marked.parse` or `DOMPurify`/`DOMPurify.sanitize` is missing; `sanitizeMarkdownHtml` returns `null` on a sanitizer throw and the renderer then withholds the HTML. QA-S2-01 strengthens this to **four** failure modes — `marked` undefined, `marked.parse` throwing, `DOMPurify` undefined, `DOMPurify.sanitize` throwing — each of which produced the specific withheld message (`Markdown renderer unavailable`, `marked boom`, `HTML sanitizer unavailable`, `HTML sanitizer rejected the output`), the escaped source as text, no live `<b>` element and an error-log entry, with no page error. |
| **S2-04b** | N12 fail-closed restore | **PASS** | Source: `renderOutputBlock` re-runs `sanitizeMarkdownHtml` on restore (`live=false`) and falls back to the withheld line + `<pre>` with `block.source`. Row green on all four combinations; the restored Markdown is not live markup and the source is shown as text. |
| **S2-05** | N03 HTML placeholder on restore / CSS re-created | **PASS** | Source: `renderOutputBlock` renders the placeholder for `html` blocks when `live` is false and always renders the isolated CSS preview. Verified that no raw cell code reaches the placeholder (`output` text contains no `s2-marker`). |
| **S2-06** | N03 static/inert standalone HTML export | **PASS** | QA-S2-05 re-parses the exported document with `DOMParser`: **0** `script`, **0** `iframe`/`object`/`embed`/`frame`, **0** `on*` attributes, **0** `javascript:` URLs, **exactly one** `<style>` (the fixed export chrome — it contains neither the cell CSS nor the cell's custom properties), the sanitized Markdown survives as HTML, and both omission notes are present. Source: `exportOutputBlockHtml` emits escaped text, a static `<table>`, a regex-validated `data:image/png;base64,…` `<img>` only, re-sanitized Markdown (or a `nb-export-warning`), and omission notes for `html`/`css`. |
| **S2-07** | N03 JSON export persisted fields only | **PASS** *(with a test-quality note, §6.2)* | QA-S2-03 replaces the row's substring check with **key-level** checks across five sinks: browser storage, the JSON export, the `.nb` download, the `.ipynb` export and the Markdown export. In all of them a cell carries exactly `{id, type, language, content, executionCount}` and none of `output`, `outputModel`, `lastExecutionTime`, `isEditingMd`; storage keeps `schemaVersion: 1` and the top-level key set `{activeId, notebooks, schemaVersion, unsavedNotebookIds}`; no new `np_` key appears. |
| **S2-08** | N14 error-log breakout payload | **PASS** | Source: rows are built with `document.createElement` + `textContent`; buttons carry only `data-error-action` / `data-error-id`; one delegated listener on `#errorLogList` (registered outside `renderErrorLogUI`, and the element is static markup at line 1372, i.e. present before the inline script at line 1416 runs). `window.copyErrorText` / `window.dismissError` are gone. Independent grep: the strings `onclick=`, `onerror=`, `onload=` appear **nowhere** in the app (static markup or generated). Copy and dismiss work; the payload is not executed. |
| **S2-09** | resize bounds + source match | **PASS** | Source matches handoff §7.2 verbatim: `typeof height !== 'number' \|\| !isFinite(height) \|\| height < 0 \|\| height > 20000` → reject, then `contentWindow === e.source` match, display clamp `Math.max(120, Math.ceil(height))`. `NaN`, `Infinity`, `-1`, `'500'`, `999999`, `20001` are all rejected; `0` clamps to `120px`; `20000` is accepted; a message with `source: window` is ignored. |
| **S2-10** | compatibility matrix | **PASS** | JS text/`Out: 2`, JSON, YAML, Markdown and CSS all render and restore; the HTML cell shows the documented placeholder. The documented compatibility change is explicit in the trust model (§2 note), the implementation record (§3.1) and the handoff preamble. |
| **S2-11a** | SQL renderer-path double | **PASS (proxy)** | The double replaces the **engine** only (`window.initSqlJs`); the cell is run with the real Run button and asserted through the real DOM. **The real sql.js engine was not exercised** → see §9 (blocked, not passed). |
| **S2-11b** | Pyodide renderer-path double | **PASS (proxy)** | Same shape: the double replaces `window.loadPyodide`; stdout, `Out:` and the plot block are asserted through the real DOM and the restore path. **The real Pyodide/matplotlib runtime was not exercised** → §9. |
| **S2-12** | static source guard | **PASS** | All guarded patterns are still absent (`cell.output`, `outputEl.innerHTML = cell.output`, `onclick="copyErrorText`, `onclick="dismissError`, `'<style>' + code`, `window.dismissError`, `window.copyErrorText`) and all required structures are present. The guard reads `h.APP_PATH`, so it follows the `NB_APP_PATH` override (required for the negative control). |

---

## 4. Defects / remediation IDs

### QA-P2A-01 — The CSS preview iframe does not apply the cell's CSS (Medium, functional + latent sink)

**Where:** `scripts/notebook-studio.html`, `buildCssPreviewFrame()` (the srcdoc assembly, app lines
~1994-2005).

**What:** the cell's CSS is concatenated into the preview document's **`<body>`** as raw text:

```js
iframe.srcdoc = '<!DOCTYPE html><html><head>…CSP meta…<style>…chrome…</style></head><body>'
  + neutralizeStyleEnd(code) +           // <-- the CSS, as BODY TEXT
  + '<div style="…">…Sample CSS Target Box…</div></body></html>';
```

Raw text in `<body>` is a text node, not a stylesheet. Consequences, reproduced on Chromium **and**
Firefox:

1. The CSS is **not applied** inside the preview: with the cell CSS `div { color: rgb(7, 7, 7); }
   body { background-color: rgb(9, 9, 9); }`, the sample box computes to `rgb(0, 0, 0)` and the
   preview body stays `rgb(255, 255, 255)`.
2. The CSS source is **rendered as visible literal text** at the top of the preview, directly above
   the "Sample CSS Target Box" whose own caption says *"This element reflects the stylesheet
   defined in this cell."* — that caption is false.
3. The CSS text is **parsed as HTML** inside the preview document: a cell containing
   `<script>window.__x=1</script><img src=x onerror="window.__x=2">` produces **live** `<script>`
   and `<img onerror>` **elements** in the preview document (confirmed by element counts and by the
   browser's own "Blocked script execution in 'about:srcdoc' because the document's frame is
   sandboxed and the 'allow-scripts' permission is not set" console message). The isolation holds
   **only** because of `sandbox=""` plus the CSP meta, and the CSP `img-src data:` blocked the
   relative `src=x` fetch (both blocks observed). So the current isolation is correct, but the
   preview is one sandbox/CSP relaxation away from being an HTML-injection sink.

**Deviation:** handoff §4 requires the CSS preview `srcdoc` to contain "the neutralized CSS, and a
fixed sample target box", and `docs/security/Notebook_Studio_Trust_Model.md` §3 rule 1 states
*"A CSS cell's `<style>` lives only inside its preview iframe"* — there is **no `<style>` element**
in the CSS preview. (For contrast, the HTML preview's companion CSS *is* applied, because browsers
wrap head text in a `<style>` element — that behaviour is pre-existing and was not changed.)

**Reproduction (QA, both browsers, both origins):**

```js
// seed one CSS cell with:  div { color: rgb(7, 7, 7); } body { background-color: rgb(9, 9, 9); }
// run it, then:
const f = page.frameLocator('iframe.css-preview-frame');
await f.locator('body > div').first().evaluate(el => getComputedStyle(el).color);
// -> "rgb(0, 0, 0)"   (expected rgb(7, 7, 7) if the CSS were applied)
await f.locator('body').evaluate(el => getComputedStyle(el).backgroundColor);
// -> "rgb(255, 255, 255)" (expected rgb(9, 9, 9))
await f.locator('body').evaluate(el => el.textContent.slice(0, 60));
// -> "div { color: rgb(7, 7, 7); } body { background-color: rgb(9, 9, 9); }Sample CSS Target Box…"
```

**Suggested remediation (for the coder; QA did not change the app):** place the neutralized CSS in
the preview's `<head>` inside an explicit `<style>` element (re-using the existing
`neutralizeStyleEnd()` `</style` neutralization), or escape the CSS so it can never be parsed as
markup. Either restores the documented "the element reflects the stylesheet" behaviour and removes
the raw-HTML parse of cell content. The audit-relevant invariant — *CSS never reaches the host
document* — is unaffected and already holds.

**Severity rationale:** Medium. It is not a failure of the N02 boundary (the host is untouched and
the preview is scriptless + CSP-restricted), but it is a visible functional defect in the feature
the batch was chartered to re-architect, it makes an in-app caption false, and it turns a *CSS*
cell into a raw-markup parse inside a preview document.

### QA-P2A-02 — Trust-model / implementation-record wording is inaccurate about the CSS preview (Low, documentation)

`docs/security/Notebook_Studio_Trust_Model.md` §3 rule 1 ("A CSS cell's `<style>` lives only inside
its preview iframe") and the implementation record §2 (N02 row) describe a `<style>` inside the CSS
preview. There is none. Once QA-P2A-01 is fixed the wording becomes accurate; if it is not fixed,
the wording must change. QA did not edit the trust model (it is the coder's artifact and the auditor
reviews it).

### QA-P2A-03 — The coder's stability evidence is not reproducible (Low, evidence reliability)

The implementation record §5/§6.7 claims a `270/270` stability run with the final spec. QA's
first run of the same command produced **267 passed / 3 failed**:

```
[firefox] phase2-security @file  S2-10 compatibility …          (Test timeout of 30000ms exceeded)
[firefox] phase2-security @http  S2-05 N03 …                     (Test timeout of 30000ms exceeded)
[firefox] phase2-security @http  S2-11a SQL renderer-path …      (Test timeout of 30000ms exceeded)
```

Root cause: the app loads CodeMirror, js-yaml, marked and DOMPurify from CDNs and the page `load`
event waits for all of them. A single cdnjs request measured **4.66 s** in this environment; with
10 parallel workers the `load` event can exceed the **30 s default per-test timeout**, and the
coder's mitigation (`page.goto(appUrl, { timeout: 60000 })`) is ineffective because the per-test
timeout dominates it. This is environmental, not an application defect, but it makes the batch's
required stability evidence non-deterministic.

**Resolution:** QA-P2A-04 (below) is the fix; the re-run is `270/270`.

### QA-P2A-04 — Test-only fix applied by QA: per-test timeout for the Phase 2 spec (applied)

`tests/phase2-security.spec.js`: `test.setTimeout(120000)` in the two describe blocks (origin rows
and the static guard), with an explanatory comment. **No assertion was added, removed, relaxed,
skipped or reworded**; only the time budget changed, so the CDN-dependent page load can finish.
After the fix: security spec `54/54`, stability `270/270`, full matrix `316/316`.

### QA-P2A-05 — DOMPurify is pinned to 3.0.9 (Informational, dependency)

The app loads `dompurify/3.0.9` from cdnjs. That version predates the 3.1.3/3.2.x mutation-XSS
hardening. With the app's configuration (`FORBID_TAGS` including `style`/`iframe`/`object`/
`form`…, `FORBID_ATTR: ['style','srcdoc']`, `ALLOW_DATA_ATTR: false`) the 20-payload battery in
QA-S2-02 — including the published `<math><mtext><table><mglyph><style>` nesting payload — was
neutralized, and no bypass was found. The pin should still be reviewed (a CDN version bump is not a
new dependency), because the trust model now rests on this sanitizer.

### QA-P2A-06 — `NB_APP_PATH` silently redirects the whole suite, not just the Phase 2 spec (Low, harness)

`tests/helpers.js` reads `process.env.NB_APP_PATH` at module scope, so it affects **every** spec
(Phase 1 included) and both origins. The default is unchanged (verified: with the variable unset
the matrix ran against the committed app blob `587d1307…`). The risk is that a stray
`NB_APP_PATH` in a CI environment would silently test a different application with no visible
signal. Suggested hardening (not applied by QA — it changes a shared helper): log the resolved app
path at start-up, or fail fast when the variable is set and a spec other than the Phase 2 one is
selected. The negative control itself is sound: QA re-derived it byte-exactly (§8, negative-control
table) and confirmed that the pre-fix app **boots** (all 38 pre-fix failures are property
assertions; **zero** `waitForSelector`/`goto` timeouts).

### QA-P2A-07 — `trackErrors` allowance lists are substring filters (Informational, harness)

The additive `extraAllow` parameter matches by substring over the whole error string. The values in
use (`ERR_FILE_NOT_FOUND`, `Failed to load resource`, `Not allowed to load local resource`,
`may not load or link to`, `Content-Security-Policy`, `Blocked script execution in`) are
resource-load/CSP-block messages, not application errors, and the existing Phase 1 callers are
unchanged. It remains possible for an application error whose text contains one of these strings to
be masked. Acceptable for this batch; noted for the auditor.

### QA-P2A-08 — S2-07's substring ban on "output" is not a key-level check (Low, test quality)

`expect(dl.bytes.toLowerCase()).not.toContain('output')` scans the whole download, so it would fail
on legitimate cell content containing the word "output" while proving nothing about *keys*.
QA-S2-03 supplies the key-level equivalent. The coder's row is not weakened by this (it also
asserts the exact key sets), so no change is required — but the row is brittle.

---

## 5. Negative control (independent re-derivation)

Extraction was done byte-exactly and verified, per the instruction **not** to use the handoff
§8.2 `Set-Content` pipeline (the coder's reported UTF-8/codepage corruption defect was therefore
not reproduced, and not relied upon):

```powershell
$prefix = Join-Path $env:TEMP 'nb-prefix-qa.html'
cmd /c "git show 3b4359f:scripts/notebook-studio.html > `"$prefix`""
git hash-object $prefix        # 6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8
git rev-parse 3b4359f:scripts/notebook-studio.html   # 6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8  (equal)
(Get-Item $prefix).Length      # 148761
```

The extracted file is byte-identical to the `3b4359f` blob and the app **boots** (the negative
control produced 38 *assertion* failures and 16 passes, with **0** navigation/selector timeouts).

Command: `NB_APP_PATH=<prefix> npx playwright test tests/phase2-security.spec.js --project=chromium
--project=firefox --reporter=list` → **38 failed / 16 passed**.

| Row | chromium @file | chromium @http | firefox @file | firefox @http | Pre-fix result | Classification |
| --- | --- | --- | --- | --- | --- | --- |
| S2-01 | FAIL | FAIL | FAIL | FAIL | fail | **targeted pre-fix failure** |
| S2-02 | pass | pass | pass | pass | pass | pre-green regression guard |
| S2-03 | pass | pass | pass | pass | pass | pre-green regression guard |
| S2-04 | FAIL | FAIL | FAIL | FAIL | fail | **targeted pre-fix failure** |
| S2-04b | FAIL | FAIL | FAIL | FAIL | fail | **targeted pre-fix failure** |
| S2-05 | FAIL | FAIL | FAIL | FAIL | fail | **targeted pre-fix failure** |
| S2-06 | FAIL | FAIL | FAIL | FAIL | fail | **targeted pre-fix failure** |
| S2-07 | FAIL | FAIL | FAIL | FAIL | fail | **targeted pre-fix failure** |
| S2-08 | FAIL | FAIL | FAIL | FAIL | fail | **targeted pre-fix failure** |
| S2-09 | FAIL | FAIL | FAIL | FAIL | fail | **targeted pre-fix failure** |
| S2-10 | FAIL | FAIL | FAIL | FAIL | fail | **targeted pre-fix failure** (documented HTML-placeholder change) |
| S2-11a | pass | pass | pass | pass | pass | pre-green regression guard |
| S2-11b | pass | pass | pass | pass | pass | pre-green regression guard |
| S2-12 | FAIL (1/browser) | — | FAIL (1/browser) | — | fail | **targeted pre-fix failure** (static guard) |

Totals: 9 rows × 4 combinations = 36 + S2-12 × 2 = **38 failed**; 4 rows × 4 = **16 passed**.
This matches the handoff §8.2 expectation (S2-01/04/05/06/07/08/09/12) plus S2-04b (restore
re-sanitization) and S2-10 (the documented placeholder change). **No test was altered to make the
pre-fix run green** (the only change QA made to the coder's spec is the timeout in QA-P2A-04,
which cannot affect the pre-fix outcome — the re-run after the fix reproduced 38/16 exactly).

Notable pre-fix evidence captured in the negative control: the pre-fix export embeds the live
`<iframe class="html-preview-frame" … srcdoc="…">` into the downloaded HTML, and the pre-fix resize
handler accepted `999999` and then `20001` as display heights.

---

## 6. Test-quality inspection

**6.1 No weakening / skipping.** `grep` over `tests/*.js`: **no** `.skip(`, **no** `.only(`, **no**
`test.fixme`, **no** `test.slow` in any spec. `playwright.config.js` sets
`forbidOnly: !!process.env.CI` (locally `.only` would be honoured — but none is present). No Phase 1
spec was edited, deleted or relaxed by the coder: `git diff 3b4359f..d88e1f9 -- tests/` shows only
additions to `tests/helpers.js` (90 insertions / 3 deletions — the 3 deletions being the
`APP_PATH` line and the two `trackErrors` signature lines) and the new `tests/phase2-security.spec.js`.

**6.2 Overfit / vacuity.** Two rows are weaker than they look and were compensated by QA:

* **S2-01** asserts the CSS *string* is present in the `srcdoc` and that the host is unaffected; it
  never asserts the CSS is applied inside the preview — the assertion set is satisfied by an
  implementation that does not preview anything (exactly the QA-P2A-01 situation).
* **S2-07** uses a whole-document substring ban on `"output"` (brittle, see QA-P2A-08) next to
  correct key-set assertions.
* **S2-12** is a static source guard; the handoff itself says "QA still inspects the source
  manually" — done, see §3 and §7.
* **S2-09** uses `Object.defineProperty(ev, 'source', …)` because Firefox refuses an opaque-origin
  `WindowProxy` in `MessageEventInit`; the app-side comparison (`contentWindow === e.source`) is
  unchanged, so the test exercises the real check.

**6.3 Console-error allowlists.** `trackErrors(page, origin, extraAllow)` is additive; Phase 1
callers are unchanged. The allowances in use are resource-load / CSP-block messages only
(QA-P2A-07). Every Phase 2 row ends with `mon.expectNone()`, and QA's own rows do the same.

**6.4 Doubles.** `installSqlDouble` and `installPyodideDouble` are labelled in comments as
*API-boundary doubles / renderer-path only*; they replace the **engine**, not the UI interaction
(the cell is run with the real Run button and asserted through the real DOM). The clipboard stub
in S2-08 is labelled. The Pyodide double's `runPythonAsync` distinguishes the matplotlib bootstrap
snippet, the figure-capture snippet and user code — matching the executor's three call sites.
The SQL double returns a fixed result set including a `null` cell, exercising the `NULL` mapping.

**6.5 `seedStorage` change.** Now seeds only the top document (`if (window.parent !== window)
return;`), because Playwright init scripts also run inside the opaque-origin sandboxed preview
iframes where `localStorage` throws. Phase 1 behaviour is unaffected (the app page is always
top-level) and the full Phase 1 matrix is green.

**6.6 `NB_APP_PATH` override.** Default unchanged and verified (§4 QA-P2A-06 for the residual
risk). It points the **file URL and the HTTP server** at the same file, and `h.APP_PATH` is
exported so the static guard follows it. The override cannot mask production behaviour in the
default configuration (all of QA's runs used the committed app; the negative control is the only
run that set it, and it is verifiable through `git hash-object`).

**6.7 QA-added strengthening matrix (committed with this report).**
`tests/phase2-qa-strengthening.spec.js` — 7 rows × 2 origins × 2 browsers = **28 tests**, all
green: QA-S2-01 (four Markdown fail-closed modes), QA-S2-02 (20-payload sanitizer battery),
QA-S2-03 (transience across five sinks, key-level), QA-S2-04 (`.nb` round-trip through the real
file input), QA-S2-05 (export parsed with `DOMParser` and asserted inert), QA-S2-06 (preview
isolation; the injected CSS-cell markup never executes), QA-S2-07 (a reload restores no output).
Each row uses the real UI and synthetic fixtures only.

---

## 7. Implementation review (source-level, independent of the tests)

**7.1 No P2-B work slipped in.** The JavaScript executor is unchanged: `new Function('console',
'nbVars', …)` and `window.nbVars` are byte-identical to `3b4359f`; only the *sink* changed
(`ctx.append` instead of `appendCellOutput(outputEl, …)`). The variable inspector, the Studio Bus
protocol, the Python/SQL engines and the native save/open flows are untouched. `git diff` on the
app adds **no** `window.*` global (the only `window.` tokens in added lines are inside the preview
iframe's own `srcdoc` script string). The IIFE is still closed (`(function() { 'use strict'; … })();`).

**7.2 No storage-key / schema / Studio-Bus / output-persistence change.** `STATE_KEY =
'np_notebook_state'`, `RECOVERY_KEY = 'np_notebook_state_recovery'`, `SCHEMA_VERSION = 1`,
`MAX_SUPPORTED_SCHEMA_VERSION = 1` and the Studio Bus keys are unchanged. The Studio Bus payload
(`sendToStudio`) still carries only `{id, targetApp, title, language, content, timestamp}` — it
never carried output and still does not. `saveState` writes exactly `{schemaVersion, activeId,
unsavedNotebookIds, notebooks:[{id,name,cells:[toPersistedCell(c)]}]}`.

**7.3 Transient output model.** `toPersistedCell(cell)` is the single persisted-cell mapping and is
used by `saveState`, `exportJson` and `persistedNotebookJson` (the `.nb` native save and its
download fallback). `createCell` seeds `outputModel: null`; `normalizeCellRaw` builds a fresh cell
record and therefore drops `output`, `outputModel`, `lastExecutionTime` and `isEditingMd` from
imported payloads; `clear-output` and "Clear all outputs" set `outputModel = null` and never write
`cell.output`. `cell.output` no longer exists anywhere in the app (`grep` → 0 hits for
`\bcell\.output\b`). The renderer uses `document.createElement` + `textContent` + `appendChild`
throughout; the only `innerHTML` writes in the whole output path are (a) `outputEl.innerHTML = ''`
to clear and (b) `view.innerHTML = safe` where `safe` is the sanitized Markdown string.

**7.4 `.nb` native-save change is correct and round-trip safe.** The `.nb` payload is now
`{id, name, cells:[{id,type,language,content,executionCount}]}`. The import path
(`normalizeNotebookRaw`) accepts exactly that shape (it needs `cells`, and uses `name`/`id` when
present) and drops the transient fields, so the round-trip semantics are unchanged — confirmed
end-to-end by QA-S2-04 (save → re-import through the real `#fileInput` → same cells, no transient
keys). The native-save flow itself (picker, handle binding, toasts, F1 semantics) is unchanged; only
the serialization mapping moved.

**7.5 Markdown fail-closed.** `sanitizeMarkdownHtml` returns `null` when DOMPurify is missing or
throws; `executeMarkdown` throws before any rendering when `marked`/`DOMPurify` are missing and
treats a `null` sanitization result as a failure; the renderer re-sanitizes on restore and on
export. The four failure modes are covered by QA-S2-01.

**7.6 Error log.** Rows are built with `createElement`/`textContent`; the source class token is
`String(source || 'General').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'general'`; the visible
source text stays `textContent`. No message is interpolated into JavaScript or markup, and no
inline handler attribute exists anywhere in the app.

**7.7 Resize handler.** Matches handoff §7.2 verbatim; `isFinite` is applied after a
`typeof height !== 'number'` guard, so no coercion is possible.

**7.8 Exports.** `exportHtml` emits only escaped text, a static `<table>`, a regex-validated PNG
data-URI `<img>`, re-sanitized Markdown (or an explicit warning) and omission notes for `html`/`css`
blocks; the document contains no `<script>`, no `<iframe>`, no event-handler attribute, no
`javascript:` URL and no cell CSS — the single `<style>` is the fixed export chrome (verified by
parsing the exported document, QA-S2-05). `exportJson` emits `{id, name, cells:[toPersistedCell]}`
only.

**7.9 Remaining `innerHTML` sinks in the app (all reviewed):** the error-log list (clear), the
theme/status icons (static), the sanitized Markdown view, output-box clears, the tab list
(`escapeHtml(nb.name)`), the cell header (static + numeric prompt), the command palette
(`escapeHtml` on title/category/shortcut) and static labels. Every untrusted value is escaped.

**7.10 Documented compatibility change.** "HTML previews are not re-created automatically" is
explicit in the handoff preamble, in `docs/security/Notebook_Studio_Trust_Model.md` §2 (transient
and restore notes) and §3 rule 3, and in the implementation record §3.1. Under the trust model it
is acceptable: the HTML cell's source is *not* re-executed on restore, the cell shows an explicit
instruction (`HTML preview not restored. Run the cell to preview.`), and the user must run the cell
again — an explicit, visible, user-triggered action. It is a deliberate narrowing of "restored
output is semi-trusted and must still pass the safe renderer": nothing is restored, so nothing
needs to pass. The CSS preview is re-created because CSS cells carry no scripts.

---

## 8. Identity and evidence table

**Application identity (independently re-derived; the app file was NOT modified by QA):**

| Item | Value |
| --- | --- |
| `git rev-parse HEAD` (at review start) | `d88e1f92103a0c20770cc6c2d738e8b13552c95f` |
| `git rev-parse HEAD:scripts/notebook-studio.html` | `587d13076cd20ee21a00f1bdbcdad1511938464c` |
| Working-tree app SHA-256 (CRLF checkout) | `7D3E47B06F363952896F7067E9493427C7E2BBF5FD5EFBD4504782E3A0BA3BD1` |
| CRLF byte count | 168,835 |
| LF-normalized byte count | 164,448 |
| LF-normalized SHA-256 | `00618A38CF4C53BB9A0C68C4588C2946E3A042A4A926C58FCF03A26D622B6635` |
| CRLF pairs / `Get-Content` lines / `Measure-Object -Line` | 4,387 / 4,388 / 4,077 |
| `git diff --check 3b4359f..d88e1f9 -- scripts/ tests/ playwright.config.js package.json .github` | exit 0 (clean) |
| `git diff --check` (QA working tree) | exit 0 (clean; only the autocrlf notice for `tests/helpers.js`) |
| Negative-control blob (`3b4359f:scripts/notebook-studio.html`) | `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8`, 148,761 bytes, `git hash-object` verified equal |
| Working tree at review start | clean (`git status --porcelain` empty) |

All identity values match the implementation record §1 exactly.

**Evidence runs (all from `C:\Git\notebook_studio`, fresh browser contexts, synthetic fixtures
only, no real browser storage touched):**

| Check | Command | QA result |
| --- | --- | --- |
| Security matrix | `npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list` | **54 passed / 0 failed** — chromium 27 (13 @file + 13 @http + 1 static), firefox 27 (13 @file + 13 @http + 1 static) |
| Full regression matrix | `npx playwright test --project=chromium --project=firefox --reporter=list` | **316 passed / 0 failed** — chromium 158, firefox 158 (per browser: phase1-import 26, phase1-persistence 90, phase1-rollback 1, phase2-security 27, phase2-qa-strengthening 14) |
| Stability | `npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list` | **270 passed / 0 failed** (after the QA-P2A-04 timeout fix). *First QA run, before the fix: 267 passed / 3 failed — see QA-P2A-03.* |
| Rollback compatibility | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2 passed / 0 failed** (1 per browser) |
| QA strengthening matrix (new) | `npx playwright test tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **28 passed / 0 failed** (7 rows × 2 origins × 2 browsers) |
| Test inventory | `npx playwright test --list` | **316 tests in 5 files** (234 Phase 1 + 54 Phase 2 coder + 28 QA) |
| Inline script syntax | `node tests/check-inline-syntax.mjs` | **OK** — inline script 1: OK (125,986 chars) |
| Syntax check of the checker | `node --check tests/check-inline-syntax.mjs` | exit 0 |
| Negative control | `NB_APP_PATH=<byte-exact 3b4359f> npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list` | **38 failed / 16 passed** (§5) |

---

## 9. Residual risks and blocked items (blocked ≠ passed)

**Blocked (not passed) — environmental or out-of-scope:**

| Item | Status | Reason |
| --- | --- | --- |
| Real `sql.js` engine path (S2-11a) | **BLOCKED** | The engine is replaced by a labeled renderer-path double; the real sql.js/sql-wasm download and the real query path were not exercised in the automated matrix. |
| Real Pyodide + matplotlib path (S2-11b) | **BLOCKED** | The runtime is replaced by a labeled renderer-path double; the ~12 MB CDN runtime, the real `runPythonAsync` and the real figure capture were not exercised. |
| WebKit / other browsers | **BLOCKED** | Not installed in this environment; outside the committed Chromium + Firefox matrix (playwright.config.js §projects). |
| CDN availability (CodeMirror, js-yaml, marked, DOMPurify) | **Environmental** | Measured 4.66 s for a single cdnjs request; the app cannot boot without them. The Markdown path now fails closed if `marked`/`DOMPurify` do not load (verified by stubbing the globals, not by blocking the network). |
| Native OS file pickers / writable | **Out of scope** | Phase 1 boundary; API-boundary doubles only. |
| Auditor decision and G2 | **Not QA's** | `docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md` is intentionally not created by QA; G2 is not declared here. |

**Residual risks (accepted, documented):**

1. **P2-B remains open.** JavaScript cells still execute in the page realm (`new Function`,
   `window.nbVars`). The S2-08 payload therefore *does* execute when a user runs it — by design,
   and explicitly out of scope for P2-A. The trust model §4 records this.
2. **The CSS preview parses cell CSS as HTML** (QA-P2A-01) — inert today only because of
   `sandbox=""` + the CSP meta.
3. **DOMPurify 3.0.9 pin** (QA-P2A-05) — no bypass found in a 20-payload battery, but the version
   predates later mXSS hardening.
4. **The HTML preview iframe keeps `allow-scripts allow-modals allow-forms`** and has no CSP: it
   can make network requests and has no resource limits — an explicit non-guarantee in the trust
   model §4. `allow-same-origin` is never granted (verified in source and at runtime).
5. **Companion CSS is inserted raw into the HTML preview's `<head>`** (pre-existing pattern,
   unchanged by this batch). Browsers wrap head text in a `<style>` element, so the CSS applies
   *inside the iframe only* (verified) and `</head>`/`<script>` inside it stays inert CSS text
   (verified: the injected `<script>` became stylesheet text, not a script element, and
   `window.__h` stayed `undefined`). No breakout was found; recorded as QA-P2A-06-class residual.
6. **`trackErrors` allowlists are substring filters** (QA-P2A-07).
7. **`NB_APP_PATH` redirects the whole suite** (QA-P2A-06).

---

## 10. What this review did **not** verify (explicit)

* The real `sql.js` and real Pyodide/matplotlib execution paths (doubles only — §9).
* WebKit or any browser outside Chromium 159 / Firefox 159.
* Behaviour with the CDNs unreachable (the fail-closed Markdown path was verified by stubbing
  `marked`/`DOMPurify`, not by blocking the network).
* The native File System Access save/open path against a real OS picker.
* Whether the **pre-fix** app showed the CSS-preview defect in the same form — it did not: pre-fix
  the CSS was applied to the *host* document (the N02 hole), so the two behaviours are not directly
  comparable; QA-P2A-01 is characterised against the handoff §4 / trust-model §3 intent.
* Whether the coder's own stability run was performed on the same machine as QA's; QA reproduced
  the flake once and then eliminated it with QA-P2A-04.
* The auditor's independent decision, the G2 gate, and the long-term maintainability of the
  single-file design.
* I did **not** modify the application, the trust model, the implementation record, the handoff,
  the pinned plan, `tests/fixtures/rollback-baseline.html` or any prior audit/QA report. The only
  changes committed by QA are (a) this report, (b) the new QA strengthening spec, (c) the
  per-test timeout in `tests/phase2-security.spec.js` (QA-P2A-04), and (d) one cycle-log line.
  Nothing was pushed, merged, reset, cleaned, stashed or switched.

---

## 11. Repository state after this review

* Branch: `wp/phase1` (unchanged; nothing pushed, merged, reset, cleaned, stashed or switched).
* Application blob unchanged: `587d13076cd20ee21a00f1bdbcdad1511938464c`.
* QA commit on top of `d88e1f9`: this report + `tests/phase2-qa-strengthening.spec.js` +
  the QA-P2A-04 timeout + one cycle-log line.
