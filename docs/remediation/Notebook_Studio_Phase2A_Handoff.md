# Notebook Studio — Phase 2 P2-A handoff (passive render/export trust boundaries)

Prepared December 2, 2026 (orchestrator → coder).
Repository: `C:\Git\notebook_studio`, branch `wp/phase1`, starting HEAD
`3b4359f2e2712b5d6b69813fb81a72125fe95ae3` (Phase 1 follow-up batch approved; G1 closed).
Governing plan: `notebook_studio_remediation_plan.md` §5 Phase 2 / G2 and §12. Trust contract:
`docs/security/Notebook_Studio_Trust_Model.md`.

This is **P2-A only**: N02 (CSS injected into the host document), N03 (rendered output restored as raw
HTML / exported as active content), N12 (conditional Markdown sanitization), N14 (error-log markup
injection), and the HTML-preview resize-message bounds. **N01 (JavaScript execution realm) is P2-B** and
must not be changed in this batch. P2-A is a compatibility change for saved HTML previews: they are no
longer re-created automatically on tab switch; the user must run the cell again. CSS previews are
re-created inside an isolated iframe.

## 0. Binding constraints

- Single-file HTML distribution; no new runtime dependencies; no build step; keep the IIFE closed (no new
  `window.*` test hooks).
- Do **not** modify `notebook_studio_remediation_plan.md`, `tests/fixtures/rollback-baseline.html`, prior
  audit reports, or any prior QA/QC report.
- Do **not** change storage key names, the Studio Bus transfer contract, `schemaVersion`, or add output
  persistence. `outputModel` is transient in-memory state only.
- Do **not** change JavaScript execution (`new Function`, `window.nbVars`, the inspector), the Python/SQL
  engines, the Studio Bus protocol, or the native save/open flows.
- Do **not** weaken, skip, delete or relax an existing assertion. Existing tests must keep passing
  unchanged, except where this handoff explicitly changes a user-visible rendering behavior; in that case
  add/replace the assertion in the new Phase 2 spec, do not edit Phase 1 tests.
- Do **not** push, merge, open a PR, reset, clean, stash, or switch branches.
- Tests use fresh browser contexts and synthetic fixtures only; never clear real browser storage.
- Labeled API-boundary doubles are allowed for the existing OS pickers/writable/storage denial, plus the
  new **SQL engine** and **Pyodide runtime** renderer tests in §7.11. They must be labeled in comments as
  test doubles and must not replace real UI interaction for the security properties.
- `tests/helpers.js` may gain a test-only `NB_APP_PATH` override (default unchanged) so the negative
  control in §8.4 can run the new spec against the pre-change app without editing the working tree.

## 1. Current vulnerable paths (source-confirmed on the starting HEAD)

| Finding | Current path | Required outcome |
| --- | --- | --- |
| N02 | `executeCss` writes `<style>` + raw cell source into `outputEl.innerHTML` in the host document (`~2869-2878`). | CSS source is rendered only inside a sandboxed, scriptless iframe with a restrictive CSP; no host `<style>` is added. |
| N03 | `runCell` snapshots `cell.output = outputEl.innerHTML` (`~2641`); `renderCells` restores it with `outputBox.innerHTML = cell.output` (`~2394-2399`); `exportHtml` embeds `cell.output` raw (`~3020`). | Replace the HTML snapshot with a structured `cell.outputModel`; rebuild output with DOM APIs; never re-insert saved HTML; export only escaped text and sanitized/allowlisted output. |
| N12 | `executeMarkdown` sanitizes only if `typeof DOMPurify !== 'undefined'`; otherwise inserts `marked` output raw (`~2919-2924`). | Fail closed: missing/throwing `marked` or `DOMPurify` shows escaped source + an error, never unsanitized HTML. Re-sanitize on restore. |
| N14 | `renderErrorLogUI` builds inline `onclick="copyErrorText('...')"` / `onclick="dismissError('...')"` strings (`~1514-1529`). | Build rows with `textContent`; copy/dismiss use delegated events and `data-*` attributes; no message interpolation into JavaScript. |
| Resize | `message` handler checks `type` and `source` but not finite/bounded height (`~3115-3129`). | Accept only a matching iframe source and a finite height in `[0, 20000]`; clamp display height. |

## 2. Data model (transient, in-memory only)

Replace `cell.output` with `cell.outputModel`. It is created by the app, never persisted, never imported,
and never exported.

```js
// cell.outputModel
{ blocks: Block[] }   // or null / absent when there is no output

// Block (discriminated union; unknown types are ignored by the renderer)
{ type: 'line',      text: string, tone: 'stdout'|'stderr'|'error'|'return' }
{ type: 'table',     columns: string[], rows: string[][] }
{ type: 'plot',      src: string }                       // must match /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/
{ type: 'markdown',  html: string, source: string }      // html is sanitized at production; source is escaped text
{ type: 'raw',       text: string }                      // escaped preformatted text (Markdown fail-closed)
{ type: 'formatted', text: string, language: 'json'|'yaml' }
{ type: 'html',      code: string, css: string }         // preview-only descriptor
{ type: 'css',       code: string }                      // preview-only descriptor
```

Rules:

1. Producers build blocks from strings/data they already own. **Never derive a block by reading
   `outputEl.innerHTML`** or any rendered markup.
2. `renderOutputBlock` is the single renderer used for live execution and restore. It must create elements
   with `document.createElement`, `textContent`, and `appendChild`; the only permitted `innerHTML` writes
   are (a) `outputEl.innerHTML = ''` to clear and (b) sanitized Markdown after
   `sanitizeMarkdownHtml()` returns a string.
3. `renderOutputBlocks(outputEl, blocks, inst, live)` clears the box and renders each valid block;
   `renderOutputBlock(outputEl, block, inst, live)` renders one block (used incrementally by `runCell`).
4. `live` is `true` only during a Run. `html` blocks render an iframe only when `live`; on restore they
   render a placeholder: `HTML preview not restored. Run the cell to preview.` `css` blocks always render
   the isolated preview (they contain no scripts).
5. `outputModel` must not contain DOM nodes, functions, raw event-handler attributes, or unvalidated
   URLs. `plot.src` must pass the PNG data-URI regex; otherwise the block is skipped.
6. `clear-output` and `Clear all outputs` set `cell.outputModel = null` (and clear the DOM). They must not
   write `cell.output`.

## 3. Execution producers

`runCell` creates a context and passes it to the language executors:

```js
function createOutputContext(outputEl, inst) {
  const blocks = [];
  return {
    blocks: blocks,
    append: function(text, tone) {            // streaming text
      const block = { type: 'line', text: String(text), tone: validTone(tone) };
      blocks.push(block);
      renderOutputBlock(outputEl, block, inst, true);
    },
    add: function(block) {                     // structured block
      blocks.push(block);
      renderOutputBlock(outputEl, block, inst, true);
    }
  };
}
```

`runCell`:

- `outputEl.innerHTML = '';` then `const ctx = createOutputContext(outputEl, inst);`.
- Call `executePython(code, ctx)`, `executeJavaScript(code, ctx)`, `executeHtml(code, ctx)`,
  `executeCss(code, ctx)`, `executeJson(code, ctx, editor)`, `executeYaml(code, ctx)`,
  `executeMarkdown(code, ctx, inst)`, `executeSql(code, ctx)`.
- On success: `cellData.outputModel = { blocks: ctx.blocks };` (keep `executionCount` and
  `lastExecutionTime` behavior).
- On failure: `ctx.append(errorMsg, 'error'); cellData.outputModel = { blocks: ctx.blocks };` then
  `logError(...)`. Partial output is preserved.
- Remove `cellData.output = outputEl.innerHTML;` entirely.
- `finally` keeps `saveState()` and `updateVariableInspector()` unchanged.

Producer mapping:

- **JavaScript**: unchanged execution semantics; `customConsole` collects lines, then
  `ctx.append(l.msg, l.type)`; a defined return value appends `Out: ...` with tone `return`.
- **Python**: `activeExecutingCellOutput` becomes an output-sink reference (rename to
  `activeOutputSink` or equivalent). The Pyodide stdout/stderr callbacks call
  `activeOutputSink.append(text, 'stdout'|'stderr')`. `Out:` uses `ctx.append(..., 'return')`;
  matplotlib figures use `ctx.add({ type: 'plot', src: 'data:image/png;base64,' + b64 })`.
- **SQL**: no rows → `ctx.append('✓ SQL query executed successfully.', 'stdout')`; each result →
  `ctx.add({ type: 'table', columns: [...strings], rows: [[...strings]] })`, with `null` rendered as
  `'NULL'` exactly as today.
- **JSON**: valid → `ctx.add({ type: 'formatted', text: formatted, language: 'json' })`; invalid →
  `ctx.append('JSON Parse Error: ' + err.message, 'error')` and `logError('JSON', ...)`.
- **YAML**: valid → `ctx.add({ type: 'formatted', text: convertedJson, language: 'yaml' })`; invalid →
  error line + `logError('YAML', ...)`.
- **Markdown**:
  ```js
  try {
    if (typeof marked === 'undefined' || typeof marked.parse !== 'function') {
      throw new Error('Markdown renderer unavailable');
    }
    if (typeof DOMPurify === 'undefined' || !DOMPurify ||
        typeof DOMPurify.sanitize !== 'function') {
      throw new Error('HTML sanitizer unavailable');
    }
    const safe = sanitizeMarkdownHtml(marked.parse(code || ''));
    if (safe === null) throw new Error('HTML sanitizer rejected the output');
    ctx.add({ type: 'markdown', html: safe, source: code || '' });
    // existing hide-editor behavior only after a successful render
  } catch (err) {
    ctx.append('Markdown output withheld: ' + err.message, 'error');
    ctx.add({ type: 'raw', text: code || '' });
    logError('Markdown', err.message, (code || '').slice(0, 100));
  }
  ```
- **HTML**: collect companion CSS exactly as today (all CSS cells, live editor value if present), then
  `ctx.add({ type: 'html', code: code, css: companionCss })`. Do not create the iframe in the executor.
- **CSS**: `ctx.add({ type: 'css', code: code })`. Do not write a host `<style>`.

### 3.1 Shared Markdown sanitizer

```js
function sanitizeMarkdownHtml(html) {
  if (typeof DOMPurify === 'undefined' || !DOMPurify ||
      typeof DOMPurify.sanitize !== 'function') return null;
  try {
    const safe = DOMPurify.sanitize(String(html), {
      FORBID_TAGS: ['style', 'link', 'meta', 'base', 'iframe', 'object', 'embed',
                    'form', 'input', 'button', 'textarea', 'select', 'option'],
      FORBID_ATTR: ['style', 'srcdoc'],
      ALLOW_DATA_ATTR: false
    });
    return typeof safe === 'string' ? safe : null;
  } catch (err) {
    return null;
  }
}
```

Use this function in both `executeMarkdown` and `renderOutputBlock` (restore), and in the HTML export for
`markdown` blocks. A `null` result is a fail-closed condition, never a reason to insert the original HTML.

## 4. Renderer requirements

- **line**: `appendCellOutput` keeps the `output-line output-<tone>` classes; validate `tone` against the
  four allowed values, default `stdout`, and set `textContent`.
- **table**: create `<table class="sql-result-table">`, `<thead>`, `<tbody>`, `<th>`/`<td>`; every cell is
  `textContent`. Do not use an HTML string.
- **plot**: create `<div class="output-plot"><img></div>`; set `img.src` only after the data-URI regex
  passes.
- **markdown**: call `sanitizeMarkdownHtml(block.html)`. If `null`, render an error line
  (`Markdown output withheld: HTML sanitizer unavailable.`) and a `<pre>` containing `block.source` via
  `textContent`. Otherwise create `<div class="markdown-rendered-view" title="Double-click to edit Markdown">`
  and set `innerHTML` to the sanitized string; attach the existing double-click-to-edit handler using
  `inst`.
- **raw**: `<pre>` with `textContent`.
- **formatted**: build a header and `<pre>` with `textContent`. `json` gets the existing
  `Format in Editor` button (property handler, `inst.editor.setValue(text)`); `yaml` shows the existing
  `Converted JSON` label. No inline handlers.
- **html** (live only): create `iframe.className = 'html-preview-frame'`,
  `iframe.sandbox = 'allow-scripts allow-modals allow-forms'` (never add `allow-same-origin`). Build the
  existing `srcdoc` document with the companion CSS, the existing fixed chrome styles, the cell code, and
  the existing resize script. Neutralize `</style` sequences in the companion CSS
  (`String(css).replace(/<\/style/gi, '<\\/style')`) before inserting it.
- **html** (restore): placeholder `<div class="output-html-placeholder">` with the text above; no iframe,
  no script, no raw code.
- **css**: create a note element (`✓ Stylesheet validated. Preview is isolated; it does not style this
  page.`) and `iframe.className = 'css-preview-frame'`, `iframe.sandbox = ''` (empty attribute: no
  scripts, forms, popups, navigation, or same-origin). `srcdoc` must include
  `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; form-action 'none'; base-uri 'none'">`,
  the neutralized CSS, and a fixed sample target box. Give the iframe a fixed display height; no resize
  script.
- **Unknown block types** are ignored. Non-string `text`/`html`/`code`/`src` values are coerced or skipped
  as above; `columns`/`rows` must be arrays of strings.

## 5. `renderCells` and output lifecycle

- `createCell` sets `outputModel: null` and no longer sets `output: ''`.
- In `renderCells`, remove the `cell.output` branch and the raw `outputBox.innerHTML = cell.output`.
  After `cellInstances.set(cell.id, {...})` (so `inst.editor` exists for the JSON button and Markdown
  double-click), call:
  ```js
  if (cell.outputModel && Array.isArray(cell.outputModel.blocks)) {
    renderOutputBlocks(outputBox, cell.outputModel.blocks, cellInstances.get(cell.id), false);
  }
  ```
- `clear-output` and `btnClearAllOutputs` set `cell.outputModel = null`.
- `saveState` continues to serialize only `id, type, language, content, executionCount` per cell (extract a
  shared `toPersistedCell(cell)` helper if useful). It must not serialize `outputModel`,
  `lastExecutionTime`, or `isEditingMd`.
- `normalizeCellRaw` already builds a fresh transient-free cell; keep that. Imported/stored
  `output`/`outputModel` fields remain ignored.
- Tab switch, move, delete, import, and reload must not resurrect a saved HTML preview or raw output
  markup.

## 6. Export contract

### 6.1 Standalone HTML (`exportHtml`)

- Source code stays escaped in `<code>` exactly as today.
- Replace `cell.output` with a static renderer over `cell.outputModel.blocks`:
  - `line`, `raw`, `formatted`: escaped text in `<div>`/`<pre>`.
  - `table`: static `<table>` with escaped `<th>`/`<td>`.
  - `plot`: `<img>` only if the PNG data-URI regex passes; otherwise omit.
  - `markdown`: re-sanitize with `sanitizeMarkdownHtml`; if `null`, emit
    `<div class="nb-export-warning">Markdown output omitted: HTML sanitizer unavailable.</div>`;
    otherwise emit the sanitized HTML.
  - `html` / `css`: omit the preview and emit
    `<div class="nb-export-note">HTML/CSS preview omitted from static export.</div>` (or separate notes).
- The export must contain no `<script>`, `<iframe>`, raw event-handler attributes, `javascript:` URLs, or
  cell CSS/stylesheet rules. The only `<style>` is the fixed export chrome.
- If `outputModel` is absent/empty, emit no output block.

### 6.2 JSON (`exportJson`)

- Export only the persisted notebook shape:
  `{ id, name, cells: [{ id, type, language, content, executionCount }] }`.
- Use the same `toPersistedCell` mapping as `saveState`; never `JSON.stringify(nb)` directly.
- No `output`, `outputModel`, `lastExecutionTime`, `isEditingMd`, `schemaVersion`, `activeId`, or
  `unsavedNotebookIds` in the download.

### 6.3 Markdown / `.ipynb`

- Unchanged; they already use source/content and do not embed rendered output.

## 7. Error log and resize handler

### 7.1 Error log

- Remove `window.dismissError` / `window.copyErrorText` global inline-handler plumbing. Keep internal
  `dismissError(id)` and `copyErrorText(text)` functions.
- Build each row with `document.createElement` and `textContent`:
  - time, source, message, count pill (`×N`), snippet (first 100 chars + `...`).
  - source class token: `String(source).toLowerCase().replace(/[^a-z0-9_-]/g, '')` (fallback `general`);
    the visible source text remains `textContent`.
  - copy button: `data-error-action="copy"`, `data-error-id="<id>"`, title `Copy Error Message`,
    `textContent` `📋`; dismiss button: `data-error-action="dismiss"`, same id, title `Dismiss`,
    `textContent` `✕`.
  - No `onclick` attribute or inline handler string anywhere in the row.
- Register one delegated listener on `#errorLogList` (outside `renderErrorLogUI`):
  ```js
  listEl.addEventListener('click', function(e) {
    const btn = e.target && e.target.closest ? e.target.closest('button[data-error-action]') : null;
    if (!btn) return;
    const id = btn.getAttribute('data-error-id');
    if (btn.getAttribute('data-error-action') === 'copy') {
      const item = errorLogs.find(function(x) { return x.id === id; });
      if (item) copyErrorText(item.message);
    } else if (btn.getAttribute('data-error-action') === 'dismiss') {
      dismissError(id);
    }
  });
  ```
- Keep the existing merge behavior, 50-entry cap, empty state, and scroll-to-bottom.

### 7.2 Resize message

```js
window.addEventListener('message', function(e) {
  const data = e.data;
  if (!data || data.type !== 'notebook-html-resize') return;
  const height = data.height;
  if (typeof height !== 'number' || !isFinite(height) || height < 0 || height > 20000) return;
  const iframes = document.querySelectorAll('iframe.html-preview-frame');
  for (let i = 0; i < iframes.length; i++) {
    if (iframes[i].contentWindow === e.source) {
      const targetHeight = Math.max(120, Math.ceil(height));
      const currentHeight = parseInt(iframes[i].style.height, 10) || iframes[i].offsetHeight;
      if (Math.abs(currentHeight - targetHeight) > 3) {
        iframes[i].style.height = targetHeight + 'px';
      }
      break;
    }
  }
});
```

Reject `NaN`, `Infinity`, negatives, strings, and values above `20000`; ignore messages whose `source`
is not a current `.html-preview-frame` content window.

## 8. Required tests — `tests/phase2-security.spec.js`

Run every origin-dependent row on both `file://` and loopback HTTP, Chromium and Firefox. Use fresh
contexts, synthetic storage fixtures, and the real UI. `trackErrors(page, origin).expectNone()` at the end
of each page test. Do not add `.skip`/`.only`; a blocked environment item is reported as blocked, never
passed.

Add labeled helper doubles to `tests/helpers.js` only for §7.11 (SQL/Pyodide renderer paths). Add the
`NB_APP_PATH` override (default: the current app) for §8.4.

| ID | Finding | Required coverage |
| --- | --- | --- |
| S2-01 | N02 | Seed a CSS cell with a host marker (`body { background-color: rgb(255,0,0) !important; } #toastMessage { display:none !important; }`). Run it. Assert: host body background is not red; no host `<style>` contains the marker; the toast is not `display:none`; exactly one `.cell-output iframe.css-preview-frame` exists with `sandbox=""` and a `srcdoc` containing the CSS and `default-src 'none'`; no `allow-scripts`. Switch to a second notebook and back; assert the preview is re-created and the host is still unaffected. |
| S2-02 | N02/N03 | Seed an HTML cell with `<script>` that tries `parent.__pwned = 1` (inside `try/catch`) and `<div id="html-marker">HTML-MARKER</div>`, plus a CSS cell with `body { --css-marker: 1; } #html-marker { color: rgb(1,2,3); }`. Run the HTML cell. Assert: iframe `sandbox` includes `allow-scripts` and **not** `allow-same-origin`; `window.__pwned` is undefined; host has no `#html-marker`; host `--css-marker` is empty; `page.frameLocator(...)` can see `#html-marker` with computed color `rgb(1, 2, 3)` (companion CSS applied inside the iframe only). |
| S2-03 | N12 | Run Markdown with a heading, `<img src=x onerror="window.__mdxss=1">`, `<script>window.__mdxss=2</script>`, and `[x](javascript:window.__mdxss=3)`. Assert the heading renders, `window.__mdxss` is undefined, and the output contains no `script`, `img[onerror]`, or `a[href^="javascript:"]`. |
| S2-04 | N12 | Fail-closed production and restore. (a) After load, set `window.DOMPurify = undefined`; run `<b>BOLD</b>`. Assert no `<b>` element in the output, the output text contains the literal `<b>BOLD</b>` (or the explicit withheld message), and the error log has an entry; no pageerror. (b) In a two-notebook fixture, run `<b>RESTORE</b>` with the sanitizer present, then set `window.DOMPurify = undefined`, switch away and back. Assert the restored Markdown is not live `<b>` markup and the source is shown as text. |
| S2-05 | N03 | Run an HTML cell, assert the live iframe; switch to another notebook and back; assert the HTML cell now shows the placeholder and no iframe. In the same fixture run a CSS cell, switch away/back, and assert its sandboxed preview is re-created. Assert no host styles from either cell. |
| S2-06 | N03 | Run HTML (with a script + `onerror` marker), CSS (`--exportcss`), Markdown (`**bold**` + `onerror` payload), and JavaScript returning an HTML string. Export standalone HTML. Remove all `<code>...</code>` source blocks from the downloaded text, then assert the remainder contains no `<script`, `<iframe`, `onerror=`, `javascript:`, or `--exportcss`; it contains `<strong>bold</strong>` and the HTML/CSS omission note; the escaped source still contains `&lt;script&gt;`. |
| S2-07 | N03 | Run cells so `outputModel` exists. Export JSON and read `np_notebook_state`. Assert the downloaded cells have exactly `id,type,language,content,executionCount`; neither the download nor storage contains `output`, `outputModel`, `lastExecutionTime`, or `isEditingMd`; storage still has `schemaVersion: 1` and no new `np_` keys. |
| S2-08 | N14 | Run a JavaScript cell throwing `XSS&#39;); window.__errxss=1; //` (the entity is the pre-fix breakout vector). Open the error log. Assert `window.__errxss` is undefined; the row text contains the literal message; no `<img>`/markup from the message; the copy and dismiss buttons have no `onclick` attribute and carry `data-error-action`; clicking copy does not execute the payload; clicking dismiss removes the row and decrements the count. |
| S2-09 | resize | Run an HTML cell. Dispatch synthetic `MessageEvent`s with `source: iframe.contentWindow` and heights `999999`, `20001`, `-1`, `NaN`, `Infinity`, `'500'`; assert the iframe height is unchanged for each. Dispatch `500`; assert `500px`. Dispatch `700` with `source: window`; assert unchanged. Optionally assert `0` clamps to `120px` and `20000` is accepted. |
| S2-10 | compatibility | Run JavaScript (`console.log('JS-LOG'); return 1+1;`), valid JSON, valid YAML, Markdown (`# MD-TITLE`), CSS, and HTML. Assert JS text includes `JS-LOG` and `Out: 2`; JSON shows `Valid JSON` and formatted text; YAML shows `Valid YAML`; Markdown renders `h1` `MD-TITLE`; CSS/HTML iframes exist. Switch away/back: text/JSON/YAML/Markdown/CSS restore; HTML is the placeholder (documented behavior change). |
| S2-11 | N03 | Labeled engine doubles: (a) route `**/sql-wasm.js` to a fake `window.initSqlJs` returning a `Database.exec()` fixture; run a SQL cell; assert a `.sql-result-table` with the expected headers/`NULL` cell; switch away/back and assert the table restores. (b) `addInitScript` a fake `window.loadPyodide` whose `runPythonAsync` returns `'PY-RESULT'` and, for the matplotlib capture script, a valid 1×1 PNG base64 array; run a Python cell; assert `Out: PY-RESULT` and an `img` with `data:image/png;base64,`; switch away/back and assert the plot restores. Label both doubles as renderer-path doubles. |
| S2-12 | source guard | Origin-independent static test: read `scripts/notebook-studio.html` and assert `\bcell\.output\b` is absent, `outputEl.innerHTML = cell.output` is absent, `onclick="copyErrorText` / `onclick="dismissError` are absent, the CSS host `<style>` + code pattern is absent, `cell.outputModel` and `sanitizeMarkdownHtml` are present, and the message handler contains `isFinite`/`20000`. This guards the exact removed patterns; QA still inspects the source manually. |

### 8.1 Test fixtures

Use a small helper in the spec:
```js
function cell(id, language, content) {
  return { id, type: language === 'markdown' ? 'markdown' : 'code', language, content, executionCount: null };
}
function workspace(cells, id = 'nbP') {
  return { activeId: id, notebooks: [{ id, name: 'phase2.nb', cells }] };
}
```
Seed with `h.seedStorage(page, { np_notebook_state: JSON.stringify(workspace(...)) })` **before**
`page.goto`. Use `h.waitForApp`, `h.runCell`, `h.switchToTab`, `h.captureDownload`, and `h.readStorage`.

### 8.2 Negative control (required)

Run the new spec against the pre-change app (`3b4359f`) using the `NB_APP_PATH` override:

```powershell
$prefix = Join-Path $env:TEMP 'nb-prefix.html'
git show 3b4359f:scripts/notebook-studio.html | Set-Content -NoNewline -Encoding utf8 $prefix
$env:NB_APP_PATH = $prefix
npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list
```

Record which rows fail. Expected pre-fix failures include S2-01, S2-04, S2-05, S2-06, S2-07, S2-08,
S2-09, and S2-12. Rows that already passed (for example the HTML sandbox in S2-02 or default DOMPurify
sanitization in S2-03) are regression guards, not evidence of a fix. Do not alter the tests to make the
pre-fix run green.

## 9. Documentation and reporting

Create/update:

1. `docs/security/Notebook_Studio_Trust_Model.md` — change the status line to “P2-A implemented, pending
   QA/audit” only after the code lands; add the `outputModel` transient-field and HTML-restore
   compatibility notes if not already explicit. Do not claim a security guarantee before runtime
   validation.
2. `docs/remediation/Notebook_Studio_Phase2A_Implementation_Record.md` — change register (finding →
   file/function → behavior), explicit compatibility changes, app identity (blob, CRLF/LF bytes,
   SHA-256, line count), test inventory, matrix results, stability, negative control, inline-syntax
   result, and residual notes.
3. `docs/audit/Notebook_Studio_Phase2A_QAQC.md` — QA/QC report with PASS/FAIL per S2 row, negative-control
   verification, and any remediation IDs.
4. `docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md` — independent auditor decision (created by the
   auditor, not the coder).
5. `docs/remediation/Notebook_Studio_Cycle_Log.md` — one line for this batch.

The coder does not self-approve. QA must re-run the matrix and inspect the source; the independent
auditor must issue a decision before G2.

## 10. Evidence commands

Run from `C:\Git\notebook_studio`:

```powershell
# Security spec (both origins are inside the spec; both browsers):
npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --reporter=list

# Full regression matrix:
npx playwright test --project=chromium --project=firefox --reporter=list

# Stability (security rows; no skips):
npx playwright test tests/phase2-security.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list

# Rollback compatibility remains green:
npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list

# Test inventory:
npx playwright test --list

# Inline script syntax (project static check):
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

Also record the LF-normalized hash and byte count (the Phase 1 record’s convention), and `git diff
--check` scoped to app/tests/config/CI (the two pinned-plan/rollback-fixture exceptions are unchanged).

## 11. Definition of done (P2-A)

- N02: CSS never reaches the host document; preview is a sandboxed, scriptless iframe with CSP.
- N03: no `cell.output` HTML snapshot; `outputModel` is transient; restore rebuilds with DOM APIs;
  HTML previews are not auto-restored; exports are static/inert and JSON exports persisted fields only.
- N12: Markdown fails closed when `marked`/`DOMPurify` is missing or throws, at production and restore.
- N14: error log rows are data-only; no inline handlers; copy/dismiss work via delegated events.
- Resize messages require a matching iframe source and a finite `[0, 20000]` height.
- All S2 rows pass on Chromium + Firefox, `file://` + HTTP; the full existing matrix stays green; the
  negative control demonstrates the targeted pre-fix failures; no test is skipped or weakened.
- No new dependency, no storage-key/schema/Studio-Bus change, no output persistence, no P2-B work.
- The implementation record and trust model are updated; QA and auditor reports exist before G2.

## 12. Stop conditions

Stop and report (do not improvise) if:

- a required property cannot be met without a new dependency, a build step, or changing the single-file
  distribution;
- an existing test must be weakened or skipped to proceed;
- `DOMPurify`/`marked`/the test doubles cannot be loaded in an origin/browser combination (report blocked
  with the exact combination and error);
- sandbox/CSP behavior differs between Chromium and Firefox on `file://` in a way that changes the
  contract (report exact evidence and proposed narrow adjustment);
- any P2-B (JavaScript execution isolation) change appears necessary to make a P2-A row pass.
