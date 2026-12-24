# Notebook Studio — Phase 2 P2-A QA/QC report (independent review)

> **Re-verified twice — after the coder's remediation pass `de7f3d4` (§12) and after the auditor
> remediation pass `6eb0a7d` (§13). Latest verdict: PASS.** §1–§11 are the original review of
> `d88e1f9` and are left unchanged as the historical record; the re-verification verdicts, the
> per-finding status and the updated evidence are in §12 and §13.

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

---

## 12. Remediation re-verification — coder pass `de7f3d4` (December 2, 2026)

Reviewer: QA/QC (independent). Subject: coder remediation commit `de7f3d4` on top of the QA/QC
review commit `5024106`, branch `wp/phase1`. Binding spec: `docs/remediation/
Notebook_Studio_Phase2A_Handoff.md`. Trust contract: `docs/security/Notebook_Studio_Trust_Model.md`
(§3 rule 1 updated by this pass). Nothing was pushed, merged, reset, cleaned, stashed or switched;
the application was **not** edited by QA.

### 12.1 Final verdict

**PASS.**

Every QA/QC finding from §4 is closed (QA-P2A-01, -02, -03/-04, -05, -06, -08) or is an explicitly
accepted informational residual that is unchanged (QA-P2A-07). No new defect was found in the
remediation pass. The application was re-verified against the source and at runtime on both
browsers and both origins; the strengthened S2-01 is proven non-vacuous by a mutation test and is
proven to be a regression guard for QA-P2A-01 by a byte-exact pre-remediation negative control.

This verdict covers the **P2-A batch only**. It does not close G2 and it is not the auditor
decision: `docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md` is still outstanding, and the
blocked items of §12.10 remain blocked (not passed).

### 12.2 Finding-by-finding status

| Finding | Status after `de7f3d4` | Independent evidence (this pass) |
| --- | --- | --- |
| **QA-P2A-01** — CSS preview did not apply the cell's CSS (CSS as raw body text, parsed as markup, visible as text) | **CLOSED** | Source: `buildCssPreviewFrame()` now emits `<style>` + `neutralizeStyleEnd(code)` + `</style>` as the **second** stylesheet in the preview `<head>`, before `</head>`; the sample box carries `id="css-preview-sample"`. Runtime (Chromium + Firefox): the sample target computes `rgb(7, 7, 7)` / `italic`, the preview body background computes `rgb(9, 9, 9)`, the body text is only the caption (no CSS source), `body.children` is exactly `['DIV#css-preview-sample']`, and the `</style><script>…</script><img onerror=…>` payload produces **0** script/img/onerror/iframe elements with `__brk` `undefined`. `sandbox=""` and the CSP meta are unchanged. §12.3. |
| **QA-P2A-02** — trust-model / record wording about the CSS preview `<style>` | **CLOSED** | `docs/security/Notebook_Studio_Trust_Model.md` §3 rule 1 now states that the preview `<head>` carries the cell CSS as a real `<style>` element, applied inside the sandboxed iframe only, and that the CSS text can never become preview markup or body text. That wording matches the implementation exactly (verified in §12.3). Record §2's N02 row remains compatible (it does not claim a `<style>` element), and record §8.1 covers the remediation explicitly. |
| **QA-P2A-03** — the coder's `270/270` stability evidence was not reproducible | **CLOSED** | Root cause (per-test 30 s timeout dominated by the wider `page.goto` timeout; CDN-dependent boot) is neutralised by QA-P2A-04, which the coder kept. QA re-ran `--repeat-each=5` on the security spec: **270/270**. |
| **QA-P2A-04** — test-only timeout fix | **CLOSED / KEPT** | `test.setTimeout(120000)` is present in both describe blocks of `tests/phase2-security.spec.js` (lines 48 and 649) and was **not** touched by the coder (`git diff 5024106..de7f3d4 -- tests/phase2-security.spec.js` shows only the S2-01 and S2-07 changes). |
| **QA-P2A-05** — DOMPurify pinned to 3.0.9 (pre-dates later mXSS hardening) | **CLOSED** | The app now loads `dompurify/3.5.1` from the **same** cdnjs path (`https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.5.1/purify.min.js`, HTTP 200, 31,296 bytes). Runtime `DOMPurify.version` = **3.5.1** on both browsers. The page still loads exactly the same five CDN libraries (no new dependency; `marked` 12.0.2 unchanged). The sanitizer configuration (`FORBID_TAGS` / `FORBID_ATTR` / `ALLOW_DATA_ATTR`) is **byte-identical** to `d88e1f9`. Independent battery of **28** payloads (the 20 of QA-S2-02 plus 8 extra mXSS / nesting / URI-scheme variants) against the app's exact config: **0** handler attributes, **0** `javascript:` URLs, **0** scripts, **0** style attributes, **0** data attributes, **0** form controls — on both browsers. No new bypass was introduced. §12.5. |
| **QA-P2A-06** — the `NB_APP_PATH` override silently redirected the whole suite | **CLOSED** | `tests/helpers.js` prints `[nb-test-helpers] NB_APP_PATH override ACTIVE — every spec in this run targets: <path>` on `console.warn` at module load whenever the variable is set, and prints **nothing** when it is unset. Verified in an override Playwright run (the banner appears) and with the variable unset (silent). The default target is unchanged (the committed app). §12.6. |
| **QA-P2A-07** — `trackErrors` allowlists are substring filters | **ACCEPTED RESIDUAL (informational), unchanged** | The allowlist mechanism is unchanged and still only used for resource-load / CSP-block messages. No regression. |
| **QA-P2A-08** — S2-07's whole-document substring ban on `output` | **CLOSED** | S2-07 now asserts the exact persisted key set **plus** key-level transience (`output`, `outputModel`, `lastExecutionTime`, `isEditingMd` absent on every cell) for both the JSON download and `np_notebook_state`, and `stored.schemaVersion === 1`. Strictly stronger than the substring check it replaces (see §12.7 for the coverage analysis — the storage top-level key set is still asserted by QA-S2-03). |
| **QA-P2A-09** (new, informational, non-blocking) | **OPEN — documentation nit only** | The implementation record §8.1 states that the strengthened S2-01 *"removes its former `extraAllow` list"*. S2-01 never had an `extraAllow` list — it has always used the plain `trackErrors(page, origin)`. The substantive claim (S2-01 runs with the plain tracker and `expectNone()`) is **true**; only the "removal" framing is inaccurate. No functional impact, no test impact. The coder may correct the wording; it does not affect this verdict. |

### 12.3 QA-P2A-01 — verification detail

**Source** (`scripts/notebook-studio.html`, `buildCssPreviewFrame`): the cell CSS is now a real
`<style>` element in the preview `<head>`:

```js
iframe.sandbox = '';                                   // unchanged
iframe.srcdoc = '<!DOCTYPE html><html><head><meta charset="utf-8">' +
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; media-src data:; form-action \'none\'; base-uri \'none\'">' +   // unchanged
  '<style>' + '  html, body { … }  body { … }' + '</style>' +          // preview chrome
  '<style>' + neutralizeStyleEnd(code) + '</style>' +                    // <-- QA-P2A-01 fix
  '</head><body>' +
  '<div id="css-preview-sample" style="…">…Sample CSS Target Box…</div>' +
  '</body></html>';
```

**Runtime (QA probe, Chromium **and** Firefox, identical results).** Cell CSS under test:
`div { color: rgb(7, 7, 7); }`, `body { background-color: rgb(9, 9, 9); }`,
`#css-preview-sample { font-style: italic; }`, `</style><script>window.__brk=1</script>`,
`<img src=x onerror="window.__brk=2">`:

| Probe | Before (`d88e1f9`) | Now (`de7f3d4`) |
| --- | --- | --- |
| sample target computed `color` | `rgb(0, 0, 0)` | **`rgb(7, 7, 7)`** |
| sample target computed `font-style` | `normal` | **`italic`** |
| preview body computed `background-color` | `rgb(255, 255, 255)` | **`rgb(9, 9, 9)`** |
| preview body text | CSS source + caption | **caption only** (`Sample CSS Target BoxThis element reflects the stylesheet defined in this cell.`) |
| preview `body.children` | text node + markup nodes | **`['DIV#css-preview-sample']`** |
| preview `script` / `img` / `[onerror]` / `iframe` elements | 1 / 1 / 1 / 0 (live markup) | **0 / 0 / 0 / 0** |
| payload global in the preview window | — | **`undefined`** (never created) |
| `</style` breakout | n/a | neutralised to `<\/style` **inside the `<style>` raw-text element** → no element created, no breakout |
| `iframe.sandbox` | `""` | `""` (unchanged) |
| CSP meta `default-src 'none'` | present | present (unchanged) |
| host `<style>` elements | app theme only | app theme only; host `body` background `rgb(11, 15, 23)` (theme), `window.__brk` `undefined` |

**New attack surface checked (the CSS is live for the first time):** a cell CSS containing
`@import url("https://evil.example/x.css")` and
`background-image: url("https://evil.example/x.png")` is **blocked by the CSP in both browsers** —
Chromium: *"Loading the stylesheet '…' violates the following Content Security Policy directive:
\"style-src 'unsafe-inline'\" … The action has been blocked."*; Firefox: *"Content-Security-Policy:
The page's settings blocked a style (style-src-elem) at … from being applied…"*; the imported
stylesheet was **not applied** (body colour `rgb(0, 0, 0)`, background `rgb(255, 255, 255)`) and
the `url()` image was **not** fetched (`background-image: none`). Making the stylesheet live
therefore opens no external-fetch surface inside the sandboxed preview.

### 12.4 The strengthened S2-01 — non-vacuity and negative controls

**The new assertions are real (not vacuous).** S2-01 now asserts, *inside* the preview:
the sample target's computed `color` = `rgb(1, 2, 3)` and `font-style` = `italic`; the preview body
background = `rgb(255, 0, 0)`; exactly **two** `<style>` elements in the preview `<head>` (chrome +
cell CSS, the second containing the payload text as inert CSS); the CSS source appears **nowhere**
as body text; `document.body.children` is exactly `['DIV#css-preview-sample']`; **0**
`script`/`img`/`iframe`/`object`/`embed` elements; **0** `onerror` attributes; `__s2xss` `undefined`;
plus, after a tab switch, the re-created preview again computes `rgb(1, 2, 3)`. All original
host-isolation assertions (no red host background, toast not hidden, no host `<style>` with the
markers, `sandbox=""`, no `allow-scripts`, the CSP text) are **kept**.

**Mutation test (proves the new assertions are the ones that catch the defect).** QA built a
throw-away mutant in `%TEMP%` — the *current* app with the cell CSS moved back into the preview
`<body>` as raw text (exactly the `d88e1f9` CSS-preview behaviour) while keeping the iframe and the
`id="css-preview-sample"` — and ran S2-01 against it via `NB_APP_PATH`:

```
Error: expect(received).toBe(expected) // Object.is equality
Expected: "rgb(1, 2, 3)"
Received: "rgb(0, 0, 0)"
  at tests/phase2-security.spec.js:125:35
4 failed   (chromium @file, chromium @http, firefox @file, firefox @http)
```

→ the row fails on the **applied-CSS** assertion, i.e. it proves the fix and not merely the host
isolation. The mutant file was deleted; the repository application was never touched.

**Negative control A — pre-remediation app `d88e1f9` (the regression guard for QA-P2A-01).**
Byte-exact extraction and identity check:

```powershell
cmd /c "git show d88e1f9:scripts/notebook-studio.html > %TEMP%\nb-prefix-d88e1f9.html"
git hash-object  %TEMP%\nb-prefix-d88e1f9.html       -> 587d13076cd20ee21a00f1bdbcdad1511938464c
git rev-parse    d88e1f9:scripts/notebook-studio.html -> 587d13076cd20ee21a00f1bdbcdad1511938464c   (equal)
(Get-Item …).Length -> 164,448 bytes
```

`NB_APP_PATH=<that file> npx playwright test tests/phase2-security.spec.js --project=chromium
--project=firefox -g "S2-01" --reporter=list` → **4 failed** (all four browser/origin
combinations) with:

```
Error: expect(locator).toHaveText(expected) failed
Locator: … locator('iframe.css-preview-frame').contentFrame().locator('#css-preview-sample')
Expected: "Sample CSS Target BoxThis element reflects the stylesheet defined in this cell."
Error: element(s) not found
```

i.e. the row fails **on the preview-content defect** (the pre-remediation preview has no sample
target and does not reflect the stylesheet) — **not** on host injection: on `d88e1f9` the host
isolation assertions (`host body not red`, `toast not hidden`, no host `<style>` with the markers)
all still **pass**, because `d88e1f9` already isolated the CSS in the iframe. The failure therefore
isolates exactly the QA-P2A-01 defect and is a genuine regression guard.

**Negative control B — pre-P2-A baseline `3b4359f` (classification unchanged).**
Byte-exact extraction verified (`git hash-object` = `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` =
`git rev-parse 3b4359f:scripts/notebook-studio.html`, 148,761 bytes). Full security spec against
it → **38 failed / 16 passed**, with exactly the §5 classification: S2-01, S2-04, S2-04b, S2-05,
S2-06, S2-07, S2-08, S2-09, S2-10 fail on all four browser/origin combinations and S2-12 fails
once per browser; S2-02, S2-03, S2-11a, S2-11b are the pre-green regression guards. The
strengthened S2-01 did not change the classification of any other row, and no test was altered to
make a pre-fix run green.

### 12.5 DOMPurify 3.5.1 — verification detail

* App line 33: `<script src="https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.5.1/purify.min.js"></script>`
  — same host, same path shape, only the version segment changed; the CDN returns HTTP 200
  (31,296 bytes).
* Runtime: `window.DOMPurify.version` = **3.5.1** (Chromium and Firefox); the API surface used by
  the app (`DOMPurify.sanitize`) is unchanged.
* **No new dependency**: the page's CDN script list is still exactly five libraries
  (codemirror 5.65.16, js-yaml 4.1.0, marked 12.0.2, dompurify 3.5.1, and the CodeMirror modes) —
  a version pin of an already-used library, not a new runtime dependency.
* **Sanitizer configuration unchanged**: `sanitizeMarkdownHtml()` is byte-identical to `d88e1f9`
  (`FORBID_TAGS: style/link/meta/base/iframe/object/embed/form/input/button/textarea/select/option`,
  `FORBID_ATTR: ['style','srcdoc']`, `ALLOW_DATA_ATTR: false`, `null` on missing/throwing
  sanitizer). The `git diff` on the app contains **no** change to that function.
* **No new bypass**: an independent 28-payload battery (QA-S2-02's 20 plus
  `javascript:` with leading whitespace / embedded newline, `<img src=x:alert(1)>`,
  `<svg><foreignObject>`, `<math><mi xlink:href="data:,…">`, two extra mXSS nesting shapes) run
  against the app's exact configuration in the live page returned **0** handler attributes, **0**
  `javascript:` URLs, **0** scripts, **0** style attributes, **0** data attributes and **0** form
  controls on both browsers. The committed end-to-end row QA-S2-02 (20 payloads through the real
  Markdown cell) is green 4/4 and 20/20 in the stability run, and the fail-closed rows
  (S2-04, S2-04b, QA-S2-01 — `marked` missing / `marked.parse` throwing / `DOMPurify` missing /
  `DOMPurify.sanitize` throwing) are green.

### 12.6 QA-P2A-06 — the `NB_APP_PATH` banner

| Condition | Observed |
| --- | --- |
| variable **unset** | `tests/helpers.js` prints **nothing**; the run targets the committed app (`scripts/notebook-studio.html`, blob `316ea8ae…`) — all of §12.9's runs above used the default. |
| variable **set** | `console.warn` at module load: `[nb-test-helpers] NB_APP_PATH override ACTIVE — every spec in this run targets: <resolved absolute path>`; observed in the override runs of §12.4 (banner present in the Playwright output) and in a direct `import('./tests/helpers.js')` check. |

The override still points the file URL **and** the loopback HTTP server at the same file, and
`h.APP_PATH` (used by the static guard S2-12) follows it, so the negative control remains sound.

### 12.7 QA-P2A-07 / QA-P2A-08 — test quality after the remediation

* **S2-07 is key-level and strictly stronger.** The brittle whole-document substring bans
  (`dl.bytes.toLowerCase()).not.toContain('output')` and the three storage equivalents) were
  replaced by: the exact top-level key set `['cells','id','name']` of the download, the exact
  per-cell key set `['content','executionCount','id','language','type']`, key-level transience
  (`output`, `outputModel`, `lastExecutionTime`, `isEditingMd` absent on every cell) for **both** the
  download and `np_notebook_state`, and `stored.schemaVersion === 1` (replacing the weaker
  `stored.toContain('"schemaVersion":1')`). Coverage of the storage **top-level** key set
  (`activeId`, `notebooks`, `schemaVersion`, `unsavedNotebookIds`) is retained by QA's own QA-S2-03
  row. No assertion was removed without a stronger replacement.
* **`trackErrors` residual (QA-P2A-07) unchanged and accepted.** The `extraAllow` mechanism is
  untouched; the allowlists in use still only cover resource-load / CSP-block messages.
* **No test weakening or skipping.** `grep` over `tests/`: **no** `.skip(`, **no** `.only(`, **no**
  `test.fixme`, **no** `test.slow` in any spec. QA-P2A-04's `test.setTimeout(120000)` is present in
  both describe blocks and was not modified. The coder's diff to `tests/phase2-security.spec.js` adds
  assertions to S2-01 and strengthens S2-07; no Phase 1 spec and no QA spec was touched
  (`git diff 5024106..de7f3d4 -- docs/audit/ tests/phase2-qa-strengthening.spec.js` is empty), and
  the pinned plan and `tests/fixtures/rollback-baseline.html` are byte-unchanged
  (blob `d0dddc013c760e3047907d3c7948cede9be85a5a`).

### 12.8 Scope guards re-checked on the remediated app

| Guard | Result |
| --- | --- |
| No P2-B work | The application diff `d88e1f9..de7f3d4` contains **only** two changes: the DOMPurify version and the CSS-preview `<head>` stylesheet. `new Function('console','nbVars',…)` and `window.nbVars` are untouched (app lines 3195-3196, 3559). JavaScript cells still execute in the page realm — P2-B remains open, as documented. |
| No storage-key / schema / Studio-Bus change | `np_notebook_state`, `np_notebook_state_recovery`, `SCHEMA_VERSION = 1`, `MAX_SUPPORTED_SCHEMA_VERSION = 1`, `gemini_studio_bus`, `gemini_studio_transfer_queue_v1`, `STUDIO_APP = 'notebook'` — all unchanged. |
| No output persistence | `toPersistedCell` is still the single persisted-cell mapping for `saveState`, `exportJson` and `persistedNotebookJson`; QA-S2-03 (key-level, five sinks) and the strengthened S2-07 both assert the absence of `output`, `outputModel`, `lastExecutionTime` and `isEditingMd`. |
| No `.nb` round-trip regression | The `.nb` serialization path was not touched; QA-S2-04 (save → re-import through the real `#fileInput` → identical cells, no transient keys) is green 4/4 and 20/20 in the stability run. |
| CSS preview isolation unchanged | `iframe.sandbox = ''` and the CSP meta are byte-identical to `d88e1f9`; the HTML preview still carries `allow-scripts allow-modals allow-forms` and never `allow-same-origin` (the string does not occur in the app). |
| Trust model accurate | §3 rule 1 now matches the implementation exactly (verified in §12.3). |

### 12.9 Updated identity and evidence

**Application identity (independently re-derived):**

| Item | Value | Matches record §8.2? |
| --- | --- | --- |
| `git rev-parse HEAD` | `de7f3d49ec119cb045e2b4a0b9e6eee4a88eec5f` | yes (parent `5024106`) |
| `git rev-parse HEAD:scripts/notebook-studio.html` | `316ea8aeb03f25ae45b2628e08bf833733ee73f7` | ✔ |
| CRLF checkout bytes / SHA-256 | 169,302 / `3E20728908C1E3409EF23EE65F8DC81352699022E64179CEFDC2E64BFAD036FC` | ✔ |
| LF-normalized bytes / SHA-256 | 164,908 / `E25FFA99601A553C8221D2D5E9FD165115F1407423C87608D9BBB5848C58DECA` | ✔ |
| CRLF pairs / `Get-Content` lines / `Measure-Object -Line` | 4,394 / 4,395 / 4,084 | ✔ |
| `git diff --check 5024106..de7f3d4 -- scripts/ tests/ playwright.config.js package.json .github` | exit 0 (clean) | ✔ |
| `git diff --check` (working tree) | exit 0 (clean) | ✔ |
| Working tree during the review | clean; QA made **no** application change | ✔ |

**Evidence runs (QA, all from `C:\Git\notebook_studio`, fresh contexts, synthetic fixtures only):**

| Check | Command | Result |
| --- | --- | --- |
| Security matrix | `npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list` | **54 passed / 0 failed** — chromium 27 (13 @file + 13 @http + 1 static), firefox 27 (13 @file + 13 @http + 1 static) |
| QA strengthening matrix | `npx playwright test tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **28 passed / 0 failed** — chromium 14 (7 @file + 7 @http), firefox 14 |
| Full regression matrix | `npx playwright test --project=chromium --project=firefox --reporter=list` | **316 passed / 0 failed** — chromium 158, firefox 158 (per browser: phase1-import 26, phase1-persistence 90, phase1-rollback 1, phase2-security 27, phase2-qa-strengthening 14) |
| Stability (security) | `npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list` | **270 passed / 0 failed** |
| Stability (QA strengthening) | `npx playwright test tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list` | **140 passed / 0 failed** |
| Rollback compatibility | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2 passed / 0 failed** (1 per browser) |
| Test inventory | `npx playwright test --list` | **316 tests in 5 files** |
| Inline script syntax | `node tests/check-inline-syntax.mjs` | **OK** — inline script 1: OK (126,451 chars) |
| Syntax check | `node --check tests/check-inline-syntax.mjs` | exit 0 (also `node --check` on `tests/phase2-security.spec.js`, `tests/phase2-qa-strengthening.spec.js`, `tests/helpers.js` → exit 0) |
| Negative control A (pre-remediation) | `NB_APP_PATH=<byte-exact d88e1f9 app> … -g "S2-01"` | **4 failed** — `#css-preview-sample` not found inside the preview (the QA-P2A-01 defect) |
| Mutation control | `NB_APP_PATH=<CSS-in-body mutant> … -g "S2-01"` | **4 failed** — `Expected "rgb(1, 2, 3)", Received "rgb(0, 0, 0)"` (the applied-CSS assertion) |
| Negative control B (pre-P2-A) | `NB_APP_PATH=<byte-exact 3b4359f app> … phase2-security.spec.js` | **38 failed / 16 passed** — classification unchanged (§12.4) |

### 12.10 Residual risks and blocked items after the remediation (blocked ≠ passed)

**Blocked (unchanged, not passed):**

| Item | Status | Reason |
| --- | --- | --- |
| Real `sql.js` engine path (S2-11a) | **BLOCKED** | The engine is still replaced by the labeled renderer-path double. |
| Real Pyodide + matplotlib path (S2-11b) | **BLOCKED** | The runtime is still replaced by the labeled renderer-path double. |
| WebKit / other browsers | **BLOCKED** | Not installed; outside the committed Chromium + Firefox matrix. |
| CDN availability (CodeMirror, js-yaml, marked, DOMPurify) | **Environmental** | The app cannot boot without them; the Markdown path fails closed if `marked`/`DOMPurify` do not load (verified by stubbing the globals). |
| Native OS file pickers / writable | **Out of scope** | Phase 1 boundary; API-boundary doubles only. |
| Auditor decision and G2 | **Not QA's** | `docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md` is intentionally **not** created by QA; G2 is **not** declared here. |

**Residual risks (unchanged unless noted):**

1. **P2-B remains open** — JavaScript cells execute in the page realm (`new Function`, `window.nbVars`).
2. **DOMPurify is a third-party CDN dependency** — the Markdown boundary now rests on a CDN response
   at runtime (version pin 3.5.1 in the file). The trust model §4 already discloses that the
   CDN-hosted dependencies are outside automated control; the pin is a version, not an integrity
   guarantee.
3. **The HTML preview iframe keeps `allow-scripts allow-modals allow-forms`** and has no CSP: it can
   make network requests and has no resource limits (explicit non-guarantee, trust model §4).
   `allow-same-origin` is never granted.
4. **The CSS preview is now a live stylesheet** (new) — its `url()` / `@import` reachability was
   re-verified as blocked by the CSP in both browsers (§12.3), so the remediation opens no new
   external-fetch surface.
5. **`trackErrors` allowlists are substring filters** (QA-P2A-07, accepted).
6. **`NB_APP_PATH` redirects the whole suite** (QA-P2A-06) — now non-silent (banner).
7. **Implementation-record wording nit** (QA-P2A-09) — informational only.

### 12.11 What this re-verification did **not** verify (explicit)

* The real `sql.js` engine and the real Pyodide/matplotlib runtime (doubles only — §12.10).
* WebKit or any browser outside Chromium 159 / Firefox 159.
* Behaviour with the CDNs unreachable (the fail-closed Markdown path was verified by stubbing
  `marked`/`DOMPurify`, not by blocking the network).
* The native File System Access save/open path against a real OS picker.
* Whether the DOMPurify 3.5.1 build served by cdnjs is byte-identical to the upstream release
  (only that it loads, reports `version === '3.5.1'` and neutralises the battery).
* The auditor's independent decision, the G2 gate, and the long-term maintainability of the
  single-file design.
* QA did **not** modify the application, the trust model, the implementation record, the handoff,
  the pinned plan, `tests/fixtures/rollback-baseline.html`, any prior audit/QA report, the coder's
  spec or QA's own strengthening spec in this pass. The only QA change in this pass is this §12
  (plus the pointer note at the top of the report). Nothing was pushed, merged, reset, cleaned,
  stashed or switched.

---

## 13. AUD remediation re-verification — coder pass `6eb0a7d` (December 2, 2026)

Reviewer: QA/QC (independent). Subject: coder remediation commit `6eb0a7d` on top of the independent
auditor decision `5f6a51a` (which itself reviewed `8dce39e`), branch `wp/phase1`. Binding spec:
`docs/remediation/Notebook_Studio_Phase2A_Handoff.md`. Trust contract:
`docs/security/Notebook_Studio_Trust_Model.md`. The auditor decision, the implementation record and
the application were **not** modified by QA. Nothing was pushed, merged, reset, cleaned, stashed or
switched.

### 13.1 Final verdict

**PASS.**

All **actionable** auditor findings are closed and verified independently (AUD-P2A-01, -02, -03, -04);
AUD-P2A-05 is unchanged and remains the informational P2-B design constraint it was recorded as.
No new defect was found in this pass; the only observation (QA-P2A-10) is an intended, documented
side effect of the auditor-requested change, not a defect.

This verdict covers the **P2-A batch only**. It does **not** close G2 and it is **not** an auditor
decision: `docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md` remains the auditor's document
(QA did not touch it), and the blocked items of §13.10 remain blocked (not passed).

### 13.2 Auditor-finding status

| Auditor finding | Status after `6eb0a7d` | Independent evidence (this pass) |
| --- | --- | --- |
| **AUD-P2A-01** — the HTML preview merged the companion CSS into the chrome stylesheet, losing the `html, body` reset (Low, functional) | **CLOSED** | Source: `executeHtml` now neutralizes **only the user's CSS text** (`companionCss += '\n<style>\n' + neutralizeStyleEnd(cssVal) + '\n</style>\n';`) and `buildHtmlPreviewFrame` no longer re-neutralizes the whole companion string, so the app's wrapper tags stay intact. Runtime (Chromium **and** Firefox): the preview `<head>` holds **2** `<style>` elements (companion + chrome), the preview body computes `margin: 0px`, `background-color: rgb(255, 255, 255)`, `overflow: hidden` — i.e. exactly the pre-P2-A values the auditor measured — while the companion CSS still applies inside the iframe (`#t` computes `rgb(1, 2, 3)`). The `</style>` breakout payload in companion CSS creates **0** elements. The CSS-cell preview path is byte-unchanged (`sandbox=""`, CSP meta, applied CSS). Host untouched. §13.3. |
| **AUD-P2A-02** — trust-model status line cited a stale app blob; engine-path disclosure incomplete (Low, documentation) | **CLOSED** | The status line now cites `70c1af89a2164a1ae6ea693cbfdf07a02c301481`, which **equals** `git rev-parse HEAD:scripts/notebook-studio.html` at `6eb0a7d` (§13.4). The new engine-path paragraph is accurate: the committed matrix exercises SQL/Python through **labeled engine doubles** (`installSqlDouble` / `installPyodideDouble`, used only in S2-11a/S2-11b/QA-S2-03), the real sql.js path was probed green by the auditor (decision §9 / AUD-10, cited correctly), and the real Pyodide/matplotlib runtime (~12 MB) remains **blocked**. |
| **AUD-P2A-03** — the 30 s boot budget broke Phase 1 / QA-strengthening runs under CDN latency (Low, harness) | **CLOSED** | `playwright.config.js` now sets a global `timeout: 120000` (7 inserted lines, **test-only**, no assertion touched). QA-P2A-04's `test.setTimeout(120000)` in `tests/phase2-security.spec.js` is **kept** (both blocks still present). The full matrix re-run at **default parallelism** is **316/316** with **zero** boot-timeout-class failures (§13.5). |
| **AUD-P2A-04** — `activeOutputSink` leaked when `getPyodide()` rejected (Informational) | **CLOSED** | Source: `executePython` now awaits `getPyodide()` **first** and assigns `activeOutputSink = ctx` only after the loader resolves, inside the existing `try`/`finally`. Decisive runtime probe (Chromium + Firefox): after a rejected load, a **late** stdout callback adds **nothing** to the failed cell (output text unchanged, still 1 output line) — on the pre-fix app `8dce39e` the same probe produced `"loader boomLATE-STDOUT"` (2 lines), i.e. the stale sink existed. Cell success-path output is unchanged. §13.6. |
| **AUD-P2A-05** — the Markdown boundary trusts the host-realm `DOMPurify` global (Informational) | **UNCHANGED (by design)** | No code change; recorded in the trust model / record as a P2-B design constraint. It is inside the documented P2-A threat model (a JavaScript-realm attacker is explicitly out of scope until P2-B closes N01) and reopens no P2-A boundary. Not a P2-A defect, so not a blocker for this verdict. |
| **QA-P2A-10** (new, informational, non-blocking) | **OPEN — observation** | The AUD-P2A-04 change has one intended side effect: stdout emitted by the **Pyodide loader itself** is no longer attributed to the running cell (measured: on `8dce39e` the cell showed `LOADER-MSGOut: PY-OK`; on `6eb0a7d` it shows `Out: PY-OK` only). The cell's own output is unaffected. The real Pyodide runtime is blocked/unexercised, so the real-world size of this delta is unverified. Not a defect — the auditor explicitly requested the assignment to move — but it is a user-visible nuance worth a line in the record. |

### 13.3 AUD-P2A-01 — verification detail

**The auditor's pre-fix table reproduced, and the fix compared against it** (QA probe, Chromium
**and** Firefox, identical values; the pre-fix column is QA's own re-measurement on the byte-exact
`8dce39e` app):

| Property (HTML preview `body`) | 3b4359f (pre-P2-A, auditor) | 8dce39e (pre-fix, QA re-measurement) | 6eb0a7d (fixed) |
| --- | --- | --- | --- |
| `style` elements in the preview `<head>` | 2 | **1** | **2** |
| `margin` | `0px` | **`8px`** | **`0px`** |
| `background-color` | `rgb(255, 255, 255)` | **`rgba(0, 0, 0, 0)`** | **`rgb(255, 255, 255)`** |
| `overflow` | `hidden` | **`visible`** | **`hidden`** |

The fixed values are identical to the pre-P2-A baseline → the P2-A chrome-reset regression is gone.

**The rest of the AUD-P2A-01 contract, verified at runtime (both browsers):**

| Property | Result on `6eb0a7d` |
| --- | --- |
| preview `<head>` `<style>` count (1 CSS cell + chrome) | **2** (companion text `.t2 { color: rgb(1, 2, 3); }`, then the chrome rules) |
| companion CSS still applies inside the iframe | **yes** — `#t` computes `rgb(1, 2, 3)` |
| preview body `margin` / `background-color` / `overflow` | `0px` / `rgb(255, 255, 255)` / `hidden` |
| preview body children | `['DIV#__nb_content__', 'SCRIPT']` — the app's own content wrapper + resize script only |
| `</style><script>window.__brk=1</script><img src=x onerror=…>` in the companion CSS | preview `<head>` still 2 styles; the payload stays **inert CSS text** (`<\/style><script>…`); **0** script/img/onerror elements from the payload; `__brk` `undefined` in the frame **and** in the host |
| CSS-cell preview path | byte-unchanged: `sandbox=""`, CSP `default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; form-action 'none'; base-uri 'none'`, `<head>` 2 styles, body `margin 0px` / `rgb(255,255,255)` / `overflow hidden`, `body.children` exactly `['DIV#css-preview-sample']`, 0 script/img elements, the cell CSS still applied (verified in QA §12.3) |
| host | no `#t` marker in the host, 1 host `<style>` (the app theme only), 0 host styles containing `.t2`, host body background `rgb(11, 15, 23)` (theme) |

**S2-02's new assertions are load-bearing.** Byte-exact pre-fix app
(`cmd /c "git show 8dce39e:scripts/notebook-studio.html > …"`; `git hash-object` =
`316ea8aeb03f25ae45b2628e08bf833733ee73f7` = `git rev-parse 8dce39e:scripts/notebook-studio.html`,
164,908 bytes) with `NB_APP_PATH`:

```
Error: expect(received).toBe(expected) // Object.is equality
Expected: 2
Received: 1
  at tests/phase2-security.spec.js:209:38
4 failed   (chromium @file, chromium @http, firefox @file, firefox @http)
```

→ S2-02 fails **4/4** on the head-style/reset signature (the first new assertion), and passes **4/4**
on `6eb0a7d`. The new assertions are therefore a genuine regression guard for AUD-P2A-01.
(Test-quality note: the `head style` count of 2 is a property of the S2-02 fixture — one CSS cell
plus the chrome — not a general invariant; with N CSS cells the preview legitimately holds N+1
styles. The assertion still isolates the regression, because the pre-fix app merged everything into
one element.)

### 13.4 AUD-P2A-02 — verification detail

* `git rev-parse HEAD:scripts/notebook-studio.html` = `70c1af89a2164a1ae6ea693cbfdf07a02c301481`;
  the trust-model status line cites exactly `70c1af89a2164a1ae6ea693cbfdf07a02c301481` → **matches**.
* The engine-path disclosure is accurate as stated: the committed matrix exercises the SQL and
  Python renderer paths through the **labeled doubles** (`tests/helpers.js`
  `installSqlDouble` / `installPyodideDouble`, used only in S2-11a, S2-11b and QA-S2-03 — verified
  by grep); the **real** sql.js path is *not* exercised by any committed row and is credited to the
  auditor's own separate probe (decision §9 / AUD-10, which the auditor recorded as green on
  Chromium and Firefox at `file://`); the **real** Pyodide/matplotlib runtime remains **blocked**.
  QA did not re-run the real sql.js path (≈10 MB wasm download) — it stays credited to the auditor
  and remains outside QA's evidence, exactly as disclosed.
* The rest of the trust model (§2 transient-field notes, §3 rules 1–6, §4 non-guarantees) is
  unchanged by this pass and remains accurate for the current app.

### 13.5 AUD-P2A-03 — verification detail

* `playwright.config.js` sets `timeout: 120000` globally (7 inserted lines, all of them the config
  value plus an explanatory comment; **no** assertion, fixture or selector changed).
* QA-P2A-04's spec-level `test.setTimeout(120000)` in `tests/phase2-security.spec.js` is **kept**
  (both describe blocks, lines 48 and 669) — it was not reverted.
* **Full matrix at default parallelism**: `npx playwright test --project=chromium --project=firefox
  --reporter=list` → **316 passed / 0 failed** (chromium 158, firefox 158), with **zero**
  boot-timeout-class failures (`Test timeout` / `Timeout … exceeded` / `waitForSelector`: 0 matches
  in the run log). The 30 s boot class the auditor hit (runs B/C/E/F) does not reproduce here.
* The Phase 1 specs and the QA strengthening spec now inherit the global budget, so the
  "environment-sensitive evidence" caveat the auditor recorded is removed for the committed matrix.

### 13.6 AUD-P2A-04 — verification detail

**Source** (`executePython`): `const py = await getPyodide();` now precedes
`activeOutputSink = ctx;`, and the assignment sits inside the existing `try` whose `finally` nulls
the sink. A rejected load therefore never installs a sink, and the `finally` only ever clears an
assignment that actually happened.

**Decisive runtime probe** (QA, Chromium + Firefox, identical results) — a labeled loader double
that stores the `stdout`/`stderr` callbacks it is handed and can reject or emit before resolving:

| Probe | `8dce39e` (pre-fix) | `6eb0a7d` (fixed) |
| --- | --- | --- |
| cell output after a **rejected** load | `loader boom` (error line), error log populated | `loader boom` (error line), error log populated |
| a **late** stdout callback after that rejection | output becomes `loader boomLATE-STDOUT`, **2** output lines → **stale sink present** | output stays `loader boom`, **1** output line → **no stale sink** |
| stdout emitted by the **loader** before it resolves | cell shows `LOADER-MSGOut: PY-OK` | cell shows `Out: PY-OK` (loader message **not** attributed to the cell) |
| cell's own output on the success path | `Out: PY-OK` | `Out: PY-OK` — **unchanged** |

The stale-sink defect is gone; the only behaviour change is the loader-time attribution recorded as
QA-P2A-10 (§13.2) — the intended consequence of the auditor's own recommendation.

### 13.7 Scope guards re-checked on the remediated app

| Guard | Result |
| --- | --- |
| No P2-B work | The app diff `5f6a51a..6eb0a7d` contains only three code hunks: the companion-CSS producer, the HTML-preview `srcdoc` assembly, and the `activeOutputSink` assignment (plus comments). `new Function('console','nbVars',…)` and `window.nbVars` are untouched. |
| No storage-key / schema / Studio-Bus change | `np_notebook_state`, `np_notebook_state_recovery`, `SCHEMA_VERSION = 1`, `MAX_SUPPORTED_SCHEMA_VERSION = 1`, `gemini_studio_bus`, `gemini_studio_transfer_queue_v1`, `STUDIO_APP = 'notebook'` — unchanged; no such token appears on any diff line. |
| No output persistence | `toPersistedCell` is still the single persisted-cell mapping (`saveState`, `exportJson`, `persistedNotebookJson`); QA-S2-03 (key-level, five sinks) and the strengthened S2-07 both assert the absence of `output`, `outputModel`, `lastExecutionTime`, `isEditingMd`. |
| No dependency change | The page's CDN script set is unchanged (15 cdnjs files; `dompurify/3.5.1`, `marked/12.0.2`, `js-yaml/4.1.0`, CodeMirror 5.65.16 + modes); `package.json` and `.github` are **untouched across the whole chain** (`git diff 3b4359f..6eb0a7d -- package.json .github` → empty). |
| No test weakening / skipping | **no** `.skip(`, `.only(`, `test.fixme` or `test.slow` in any spec; the coder's diff to `tests/phase2-security.spec.js` is **+20 lines, 0 deletions** (the new S2-02 assertions only); the Phase 1 specs, the QA strengthening spec and the pinned plan / rollback fixture are byte-unchanged; QA-P2A-04's timeout remains. |
| CSS-cell preview path | `buildCssPreviewFrame()` is **byte-unchanged** by this pass (`git diff` shows no line from that function) — `sandbox=""`, the CSP meta and the applied `<style>` from QA-P2A-01 are all preserved. |

### 13.8 Updated identity and evidence

**Application identity (independently re-derived; the app was not edited by QA):**

| Item | Value | Matches record §9.2? |
| --- | --- | --- |
| `git rev-parse HEAD` | `6eb0a7dee50c1c4d56a94db5a8b3d724d7a657ef` | ✔ (parent `5f6a51a`) |
| `git rev-parse HEAD:scripts/notebook-studio.html` | `70c1af89a2164a1ae6ea693cbfdf07a02c301481` | ✔ |
| CRLF checkout bytes / SHA-256 | 169,965 / `BF87F88417B1AF67AC0B2B36CDB77CF08FE1303CF17F0AF98A21A2677AAEAF9C` | ✔ |
| LF-normalized bytes / SHA-256 | 165,562 / `47C0AB355161B17F362927FB620751FD31658D1E304C8AD772F7B8374C7288D4` | ✔ |
| CRLF pairs / `Get-Content` lines / `Measure-Object -Line` | 4,403 / 4,404 / 4,093 | ✔ |
| `git diff --check 5f6a51a..6eb0a7d -- scripts/ tests/ playwright.config.js package.json .github` | exit 0 (clean) | ✔ |
| `git diff --check 3b4359f..6eb0a7d -- scripts/ tests/ playwright.config.js package.json .github` | exit 0 (clean; whole chain) | ✔ |
| Working tree during the review | clean (QA made no application change) | ✔ |

**Evidence runs (QA, all from `C:\Git\notebook_studio`, fresh contexts, synthetic fixtures only):**

| Check | Command | Result |
| --- | --- | --- |
| Security matrix | `npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list` | **54 passed / 0 failed** — chromium 27 (13 @file + 13 @http + 1 static), firefox 27 (13 @file + 13 @http + 1 static) |
| S2-02 alone (AUD-P2A-01 row) | `… -g "S2-02"` | **4 passed / 0 failed** on `6eb0a7d`; **4 failed** on byte-exact `8dce39e` |
| QA strengthening matrix | `npx playwright test tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **28 passed / 0 failed** — chromium 14 (7 @file + 7 @http), firefox 14 |
| Full regression matrix (default parallelism) | `npx playwright test --project=chromium --project=firefox --reporter=list` | **316 passed / 0 failed** — chromium 158, firefox 158 (per browser: phase1-import 26, phase1-persistence 90, phase1-rollback 1, phase2-security 27, phase2-qa-strengthening 14); **0** boot-timeout-class failures |
| Stability (security) | `… tests/phase2-security.spec.js … --repeat-each=5` | **270 passed / 0 failed** |
| Stability (QA strengthening) | `… tests/phase2-qa-strengthening.spec.js … --repeat-each=5` | **140 passed / 0 failed** |
| Rollback compatibility | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2 passed / 0 failed** (1 per browser) |
| Test inventory | `npx playwright test --list` | **316 tests in 5 files** |
| Inline script syntax | `node tests/check-inline-syntax.mjs` | **OK** — inline script 1: OK (127,108 chars) |
| Syntax checks | `node --check` on `tests/check-inline-syntax.mjs`, `tests/phase2-security.spec.js`, `tests/phase2-qa-strengthening.spec.js`, `tests/helpers.js`, `playwright.config.js` | exit 0 (all five) |
| Negative control A (pre-remediation) | `NB_APP_PATH=<byte-exact 8dce39e app> … -g "S2-02"` | **4 failed** — `Expected: 2 / Received: 1` (head-style signature) |
| Negative control B (pre-P2-A) | `NB_APP_PATH=<byte-exact 3b4359f app> … tests/phase2-security.spec.js` | **38 failed / 16 passed**; **0** goto/selector timeouts; 38 assertion failures → the pre-fix app booted and every failure is a property assertion; classification identical to QA §5 and auditor §3 Control B (S2-01/04/04b/05/06/07/08/09/10 ×4 + S2-12 ×2 fail; S2-02/03/11a/11b pre-green) |

Both control extractions were byte-exact and hash-verified:
`8dce39e` → `git hash-object` = `316ea8aeb03f25ae45b2628e08bf833733ee73f7` = `git rev-parse
8dce39e:scripts/notebook-studio.html` (164,908 bytes); `3b4359f` →
`6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` = `git rev-parse 3b4359f:scripts/notebook-studio.html`
(148,761 bytes).

### 13.9 Residual risks and blocked items (blocked ≠ passed)

**Blocked (unchanged, not passed):**

| Item | Status | Reason |
| --- | --- | --- |
| Real `sql.js` engine path | **BLOCKED for the committed matrix** (auditor-probed green separately) | The committed row S2-11a still uses the labeled renderer-path double; the real sql.js path was exercised only by the auditor's own probe (decision §9 / AUD-10), not by any committed row. |
| Real Pyodide + matplotlib path | **BLOCKED** | The ~12 MB runtime is never exercised; S2-11b and QA-S2-03 use the labeled double. |
| WebKit / other browsers | **BLOCKED** | Not installed; outside the committed Chromium + Firefox matrix. |
| CDNs unreachable (true network outage) | **BLOCKED** | The Markdown fail-closed path is verified by stubbing the globals, not by blocking the network; the app cannot boot without its CDN libraries. |
| Native OS pickers | **Out of scope** | Phase 1 boundary; API-boundary doubles only. |
| Auditor decision amendment and G2 | **NOT QA's** | QA did not create or amend the auditor decision and does not declare G2. |

**Residual risks (unchanged unless noted):**

1. **P2-B remains open** — JavaScript cells execute in the page realm (`new Function`,
   `window.nbVars`); AUD-P2A-05 (the host-realm `DOMPurify` trust) is inherited by P2-B as a design
   constraint.
2. **The HTML preview iframe keeps `allow-scripts allow-modals allow-forms`** with no CSP and no
   resource limits (explicit non-guarantee, trust model §4); `allow-same-origin` is never granted.
3. **CDN integrity** — the DOMPurify pin has no SRI attestation.
4. **`trackErrors` allowlists** are substring filters (QA-P2A-07, accepted).
5. **`NB_APP_PATH` redirects the whole suite**, now banner-verified (QA-P2A-06 closed).
6. **Loader-time stdout is no longer attributed to a cell** (QA-P2A-10, informational).
7. **The global 120 s test budget** removes the boot-timeout class but also lengthens the worst-case
   hang of a genuinely stuck test; a real hang now takes up to 120 s instead of 30 s to surface.
   Test-only, accepted.

### 13.10 What this re-verification did **not** verify (explicit)

* The real `sql.js` engine path and the real Pyodide/matplotlib runtime (doubles only; the real
  sql.js result stays credited to the auditor's separate probe).
* WebKit or any browser outside Chromium 159 / Firefox 159.
* Behaviour with the CDNs unreachable, and the real-world size of the loader-time-stdout delta
  (QA-P2A-10) — the Pyodide loader is never really loaded.
* Pixel-level visual parity of the previews (computed styles only, as in the auditor's own check).
* The auditor's amendment of its decision — QA has no authority over it and did not touch it.
* The long-term maintainability of the single-file distribution and of the CDN-pinned dependencies.
* QA did **not** modify the application, the auditor decision, the implementation record, the
  handoff, the pinned plan, `tests/fixtures/rollback-baseline.html`, any prior audit/QA report, the
  coder's spec or QA's own strengthening spec in this pass. The only QA change is this §13 (plus
  the pointer note at the top of the report and one cycle-log line). Nothing was pushed, merged,
  reset, cleaned, stashed or switched.
