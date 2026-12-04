// Phase 2 P2-A — QA/QC strengthening matrix (independent review).
//
// Added by the QA/QC reviewer for the Phase 2 P2-A batch; it does not replace
// or relax any assertion in tests/phase2-security.spec.js. Every row drives
// the real application UI on both origins (file:// and loopback HTTP) and both
// matrix browsers (Chromium + Firefox).
//
// Rows:
//   QA-S2-01  N12  Markdown fails closed for EVERY broken dependency
//                    (marked missing, marked.parse throws, DOMPurify missing,
//                    DOMPurify.sanitize throws) — production path.
//   QA-S2-02  N12  Markdown sanitizer bypass battery (entities, style attrs,
//                    iframes, javascript: URLs, mXSS/nesting) through the real
//                    Markdown cell.
//   QA-S2-03  N03  The structured output model is transient: no output /
//                    outputModel / lastExecutionTime / isEditingMd reaches
//                    browser storage, the .nb download, the JSON export or
//                    the .ipynb export.
//   QA-S2-04  N03  .nb native-save round-trip: the saved file re-imports with
//                    the same cells and no transient fields.
//   QA-S2-05  N03  The standalone HTML export is inert when it is parsed:
//                    no script, no iframe, no event-handler attribute, no
//                    javascript: URL, exactly one <style> (export chrome).
//   QA-S2-06  N02  Preview frames stay isolated: markup inside a CSS cell
//                    never executes, and the HTML preview never gains
//                    allow-same-origin.
//   QA-S2-07  N03  A reload restores no rendered output (the model is
//                    in-memory only).
//
// Labeled API-boundary doubles used here (per the Phase 2 handoff §0/§7):
//   - h.installPyodideDouble (fake Pyodide runtime — renderer-path double)
//   - clipboard stub in QA-S2-01 (clipboard API boundary)
// No .skip / .only: a blocked environment item is reported as blocked, never
// passed.

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

// The application loads CodeMirror, js-yaml, marked and DOMPurify from CDNs;
// the page-load budget must tolerate CDN latency (QA-P2A-04).
test.describe.configure({ mode: 'parallel' });

function cell(id, language, content) {
  return { id, type: language === 'markdown' ? 'markdown' : 'code', language, content, executionCount: null };
}

function workspace(cells, id = 'nbQ') {
  return { activeId: id, notebooks: [{ id, name: 'qa.nb', cells }] };
}

const PERSISTED_KEYS = ['content', 'executionCount', 'id', 'language', 'type'];
const TRANSIENT_KEYS = ['isEditingMd', 'lastExecutionTime', 'output', 'outputModel'];

// A battery of Markdown payloads that must stay inert after marked + the
// app's DOMPurify configuration. Covers the categories the review asked for:
// entities, style attributes, iframes/objects, javascript: URLs and the
// known mXSS / nesting shapes.
const MD_PAYLOADS = [
  '<img src=x onerror="window.__mdxss=1">',
  '<a href="javascript:window.__mdxss=2">link</a>',
  '<a href="&#106;avascript:window.__mdxss=3">link</a>',
  '<div style="background:url(javascript:window.__mdxss=4)">styled</div>',
  '<iframe src="javascript:window.__mdxss=5"></iframe>',
  '<iframe srcdoc="<script>window.__mdxss=6</script>"></iframe>',
  '<svg><g onload="window.__mdxss=7"></g></svg>',
  '<details open ontoggle="window.__mdxss=8">x</details>',
  '<math><mtext><table><mglyph><style><!--</style><img title="--><img src=1 onerror=window.__mdxss=9>">',
  '<form><input name="a"><button>b</button></form>',
  '<meta http-equiv="refresh" content="0;url=javascript:window.__mdxss=10">',
  '<base href="javascript:">',
  '<object data="javascript:window.__mdxss=11"></object><embed src="javascript:window.__mdxss=12">',
  '<template><script>window.__mdxss=13</script></template>',
  '<noscript><p title="</noscript><img src=x onerror=window.__mdxss=14>">',
  '<textarea></textarea><img src=x onerror=window.__mdxss=15>',
  '<xss id=x tabindex=1 onfocus=window.__mdxss=16 autofocus>',
  '<style>@import url(//evil.example/x.css)</style>',
  '<link rel="stylesheet" href="//evil.example/x.css">',
  '<body onload="window.__mdxss=17">',
];

for (const origin of ORIGINS) {
  test.describe(`phase2-qa @${origin}`, () => {
    let appUrl;

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // -----------------------------------------------------------------
    // QA-S2-01: Markdown fails closed for every broken dependency
    // -----------------------------------------------------------------
    test('QA-S2-01 N12: Markdown fails closed when marked or DOMPurify is missing or throws', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('q1', 'markdown', '<b>A</b>'),
          cell('q2', 'markdown', '<b>B</b>'),
          cell('q3', 'markdown', '<b>C</b>'),
          cell('q4', 'markdown', '<b>D</b>'),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      const out = (i) => page.locator('.notebook-cell').nth(i).locator('.cell-output');

      // (a) marked unavailable
      await page.evaluate(() => { window.__markedOrig = window.marked; window.marked = undefined; });
      await h.runCell(page, 0);
      await expect(out(0)).toContainText('Markdown output withheld: Markdown renderer unavailable');
      await expect(out(0)).toContainText('<b>A</b>');
      expect(await page.evaluate(() => !!document.querySelector('.cell-output b'))).toBe(false);

      // (b) marked.parse throws
      await page.evaluate(() => {
        window.marked = { parse: function() { throw new Error('marked boom'); } };
      });
      await h.runCell(page, 1);
      await expect(out(1)).toContainText('Markdown output withheld: marked boom');
      await expect(out(1)).toContainText('<b>B</b>');
      expect(await page.evaluate(() => !!document.querySelector('.cell-output b'))).toBe(false);

      // (c) DOMPurify unavailable
      await page.evaluate(() => {
        window.marked = window.__markedOrig;
        window.__purifyOrig = window.DOMPurify;
        window.DOMPurify = undefined;
      });
      await h.runCell(page, 2);
      await expect(out(2)).toContainText('Markdown output withheld: HTML sanitizer unavailable');
      await expect(out(2)).toContainText('<b>C</b>');
      expect(await page.evaluate(() => !!document.querySelector('.cell-output b'))).toBe(false);

      // (d) DOMPurify.sanitize throws
      await page.evaluate(() => {
        window.DOMPurify = {
          sanitize: function() { throw new Error('purify boom'); },
        };
      });
      await h.runCell(page, 3);
      await expect(out(3)).toContainText('Markdown output withheld: HTML sanitizer rejected the output');
      await expect(out(3)).toContainText('<b>D</b>');
      expect(await page.evaluate(() => !!document.querySelector('.cell-output b'))).toBe(false);

      // Every failure is reported in the error log, and no page error escaped.
      expect(await h.errorCount(page)).toBeGreaterThanOrEqual(4);
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // QA-S2-02: Markdown sanitizer bypass battery
    // -----------------------------------------------------------------
    test('QA-S2-02 N12: Markdown bypass battery stays inert in the rendered output', async ({ page }) => {
      const mon = h.trackErrors(page, origin, [
        // Deliberately broken <img src=x> payloads inside the rendered
        // Markdown produce failed resource loads (environmental noise).
        'ERR_FILE_NOT_FOUND',
        'Failed to load resource',
        'Not allowed to load local resource',
      ]);
      const md = ['# MD-BATTERY', ''].concat(MD_PAYLOADS).join('\n\n');
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([cell('q1', 'markdown', md)])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0);
      await expect(page.locator('.notebook-cell').nth(0).locator('.markdown-rendered-view h1')).toHaveText('MD-BATTERY');

      expect(await page.evaluate(() => window.__mdxss)).toBeUndefined();

      const checks = await page.evaluate(() => {
        const box = document.querySelector('.notebook-cell .cell-output');
        const handlerAttrs = [];
        box.querySelectorAll('*').forEach((el) => {
          for (const a of Array.from(el.attributes)) {
            if (/^on/i.test(a.name)) handlerAttrs.push(el.tagName + '@' + a.name);
          }
        });
        const jsUrls = [];
        box.querySelectorAll('*').forEach((el) => {
          for (const a of Array.from(el.attributes)) {
            if (/^(href|src|action|data|xlink:href)$/i.test(a.name) && /^\s*javascript:/i.test(a.value)) {
              jsUrls.push(el.tagName + '@' + a.name);
            }
          }
        });
        return {
          scripts: box.querySelectorAll('script').length,
          iframes: box.querySelectorAll('iframe,object,embed,frame,frameset').length,
          handlerAttrs,
          jsUrls,
          styleAttrs: box.querySelectorAll('[style]').length,
          styleEls: box.querySelectorAll('style').length,
          dataAttrs: box.querySelectorAll('[data-x], [data-error-action], [data-error-id]').length,
          forms: box.querySelectorAll('form,input,button,textarea,select,option').length,
          metas: box.querySelectorAll('meta,base,link').length,
          imgs: box.querySelectorAll('img').length,
          anchors: box.querySelectorAll('a').length,
          svgs: box.querySelectorAll('svg').length,
        };
      });

      expect(checks.scripts).toBe(0);
      expect(checks.iframes).toBe(0);
      expect(checks.handlerAttrs).toEqual([]);
      expect(checks.jsUrls).toEqual([]);
      expect(checks.styleAttrs).toBe(0);
      expect(checks.styleEls).toBe(0);
      expect(checks.dataAttrs).toBe(0);
      expect(checks.forms).toBe(0);
      expect(checks.metas).toBe(0);
      // Positive control: the payloads really did reach the renderer as
      // elements (the sanitizer kept the harmless parts, dropped the rest).
      expect(checks.imgs).toBeGreaterThanOrEqual(1);
      expect(checks.anchors).toBeGreaterThanOrEqual(1);
      expect(checks.svgs).toBeGreaterThanOrEqual(1);
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // QA-S2-03: the structured output model is transient
    // -----------------------------------------------------------------
    test('QA-S2-03 N03: outputModel, output, lastExecutionTime and isEditingMd never leave memory', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideDouble(page); // API-boundary double (renderer-path)
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('q1', 'javascript', "console.log('QA-LOG');\nreturn 42;"),
          cell('q2', 'json', '{\n  "a": 1\n}'),
          cell('q3', 'yaml', 'a: 1'),
          cell('q4', 'markdown', '# QA-MD'),
          cell('q5', 'css', '.qa { color: rgb(1,2,3); }'),
          cell('q6', 'html', '<div id="qa">QA</div>'),
          cell('q7', 'python', 'plt.plot([1, 2])'),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      for (let i = 0; i < 7; i++) await h.runCell(page, i);
      await expect(page.locator('.notebook-cell').nth(0).locator('.cell-output')).toContainText('Out: 42');

      // (a) browser storage
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.schemaVersion).toBe(1);
      stored.notebooks.forEach((nb) => {
        expect(Object.keys(nb).sort()).toEqual(['cells', 'id', 'name']);
        nb.cells.forEach((c) => {
          expect(Object.keys(c).sort()).toEqual(PERSISTED_KEYS);
          TRANSIENT_KEYS.forEach((k) => expect(k in c).toBe(false));
        });
      });
      expect(Object.keys(stored).sort()).toEqual(
        ['activeId', 'notebooks', 'schemaVersion', 'unsavedNotebookIds'].sort(),
      );

      // (b) JSON export
      const jsonDl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      });
      const parsedJson = JSON.parse(jsonDl.bytes);
      expect(Object.keys(parsedJson).sort()).toEqual(['cells', 'format', 'formatVersion', 'id', 'name']);
      parsedJson.cells.forEach((c) => {
        expect(Object.keys(c).sort()).toEqual(PERSISTED_KEYS);
        TRANSIENT_KEYS.forEach((k) => expect(k in c).toBe(false));
      });

      // (c) .nb download (native-save serialization / download fallback)
      await h.installNoPicker(page); // API-boundary double (no native picker)
      const nbDl = await h.captureDownload(page, async () => {
        await page.click('#btnSaveNotebook');
      });
      const parsedNb = JSON.parse(nbDl.bytes);
      expect(Object.keys(parsedNb).sort()).toEqual(['cells', 'format', 'formatVersion', 'id', 'name']);
      parsedNb.cells.forEach((c) => {
        expect(Object.keys(c).sort()).toEqual(PERSISTED_KEYS);
        TRANSIENT_KEYS.forEach((k) => expect(k in c).toBe(false));
      });

      // (d) .ipynb export (Phase 4: valid nbformat 4.4 shape. Markdown cells
      // must not carry outputs/execution_count; code cells must carry a real
      // outputs array. The transient-field bans below are unchanged.)
      const ipynbDl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportIpynb');
      });
      const parsedIpynb = JSON.parse(ipynbDl.bytes);
      expect(parsedIpynb.cells.length).toBe(7);
      parsedIpynb.cells.forEach((c) => {
        if (c.cell_type === 'markdown') {
          expect(Object.keys(c).sort()).toEqual(['cell_type', 'metadata', 'source']);
        } else {
          expect(Object.keys(c).sort()).toEqual(
            ['cell_type', 'execution_count', 'metadata', 'outputs', 'source']);
          expect(Array.isArray(c.outputs)).toBe(true);
        }
      });
      expect(ipynbDl.bytes).not.toContain('outputModel');
      expect(ipynbDl.bytes).not.toContain('lastExecutionTime');
      expect(ipynbDl.bytes).not.toContain('isEditingMd');

      // (e) Markdown export
      const mdDl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportMarkdown');
      });
      expect(mdDl.bytes).not.toContain('outputModel');
      expect(mdDl.bytes).not.toContain('lastExecutionTime');
      expect(mdDl.bytes).not.toContain('isEditingMd');

      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // QA-S2-04: .nb round-trip
    // -----------------------------------------------------------------
    test('QA-S2-04 N03: the saved .nb re-imports with the same cells and no transient fields', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installNoPicker(page); // API-boundary double (no native picker)
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('q1', 'javascript', "console.log('RT');\nreturn 42;"),
          cell('q2', 'markdown', '# RT-MD'),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);
      await h.runCell(page, 0);
      await h.runCell(page, 1);

      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnSaveNotebook');
      });
      const saved = JSON.parse(dl.bytes);
      expect(saved.cells.length).toBe(2);

      // Re-import the saved bytes through the real file input.
      await page.setInputFiles('#fileInput', {
        name: 'qa.nb',
        mimeType: 'application/json',
        buffer: Buffer.from(dl.bytes, 'utf8'),
      });
      await page.waitForTimeout(400);

      const imported = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      const nb = imported.notebooks.find((n) => n.name === 'qa.nb');
      expect(nb).toBeTruthy();
      expect(nb.cells.length).toBe(2);
      expect(nb.cells.map((c) => c.content).join('|')).toBe(
        saved.cells.map((c) => c.content).join('|'),
      );
      nb.cells.forEach((c) => {
        expect(Object.keys(c).sort()).toEqual(PERSISTED_KEYS);
        TRANSIENT_KEYS.forEach((k) => expect(k in c).toBe(false));
      });
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // QA-S2-05: the standalone HTML export is inert
    // -----------------------------------------------------------------
    test('QA-S2-05 N03: the exported standalone HTML parses into an inert document', async ({ page }) => {
      const mon = h.trackErrors(page, origin, [
        'ERR_FILE_NOT_FOUND',
        'Not allowed to load local resource',
        'may not load or link to',
      ]);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('q1', 'html', '<script>window.__ex=1</' + 'script>\n<img src=x onerror="window.__ex=2">\n<div>EX</div>'),
          cell('q2', 'css', ':root { --qaexport: 1; } .qa-target { color: rgb(1,2,3); }'),
          cell('q3', 'markdown', '**bold**\n\n<img src=x onerror="window.__ex=3">'),
          cell('q4', 'javascript', "return '<b>JS-OUT</b>';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);
      for (let i = 0; i < 4; i++) await h.runCell(page, i);

      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportHtml');
      });

      // Parse the exported document in isolation and inspect the result.
      const audit = await page.evaluate((html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const handlerAttrs = [];
        doc.querySelectorAll('*').forEach((el) => {
          for (const a of Array.from(el.attributes)) {
            if (/^on/i.test(a.name)) handlerAttrs.push(el.tagName + '@' + a.name);
          }
        });
        const jsUrls = [];
        doc.querySelectorAll('*').forEach((el) => {
          for (const a of Array.from(el.attributes)) {
            if (/^(href|src|action|data|xlink:href)$/i.test(a.name) && /^\s*javascript:/i.test(a.value)) {
              jsUrls.push(el.tagName + '@' + a.name);
            }
          }
        });
        return {
          scripts: doc.querySelectorAll('script').length,
          iframes: doc.querySelectorAll('iframe,object,embed,frame').length,
          styles: doc.querySelectorAll('style').length,
          styleText: Array.from(doc.querySelectorAll('style')).map((s) => s.textContent).join('|'),
          handlerAttrs,
          jsUrls,
          imgs: doc.querySelectorAll('img').length,
          strong: doc.querySelectorAll('strong').length,
          notes: doc.querySelectorAll('.nb-export-note').length,
          warnings: doc.querySelectorAll('.nb-export-warning').length,
          text: doc.body.textContent.slice(0, 400),
        };
      }, dl.bytes);

      expect(audit.scripts).toBe(0);
      expect(audit.iframes).toBe(0);
      expect(audit.handlerAttrs).toEqual([]);
      expect(audit.jsUrls).toEqual([]);
      // Exactly one stylesheet: the fixed export chrome.
      expect(audit.styles).toBe(1);
      expect(audit.styleText).not.toContain('qaexport');
      expect(audit.styleText).not.toContain('qa-target');
      // Markdown output survived as sanitized HTML; previews were omitted.
      expect(audit.strong).toBeGreaterThanOrEqual(1);
      expect(audit.notes).toBe(2);
      expect(audit.text).toContain('HTML preview omitted from static export.');
      expect(audit.text).toContain('CSS preview omitted from static export.');
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // QA-S2-06: preview frames stay isolated
    // -----------------------------------------------------------------
    test('QA-S2-06 N02: markup inside a CSS cell never executes and the preview never gains same-origin', async ({ page }) => {
      const mon = h.trackErrors(page, origin, [
        'ERR_FILE_NOT_FOUND',
        'Failed to load resource',
        'Not allowed to load local resource',
        'may not load or link to',
        // Positive evidence of the isolation: the sandbox and the CSP meta
        // block the deliberately injected markup inside the CSS preview.
        'Blocked script execution in',
        'Content-Security-Policy',
        'Content Security Policy',
        'sandboxed',
      ]);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('q1', 'css', '<script>window.__qaexec=1</' + 'script><img src=x onerror="window.__qaexec=2">'),
          cell('q2', 'html', '<script>try { parent.__qapwned = 1; } catch (e) {}</' + 'script><div id="qa-marker">M</div>'),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0); // CSS cell
      await h.runCell(page, 1); // HTML cell

      const cssFrame = page.frameLocator('iframe.css-preview-frame');
      const htmlFrame = page.frameLocator('iframe.html-preview-frame');

      // The CSS preview frame cannot run scripts (empty sandbox + CSP).
      const cssWin = await cssFrame.locator('body').evaluate((el) => {
        const w = el.ownerDocument.defaultView;
        return { exec: w.__qaexec, scripts: el.ownerDocument.querySelectorAll('script').length };
      });
      expect(cssWin.exec).toBeUndefined();

      // The HTML preview keeps allow-scripts and never allow-same-origin.
      const sandbox = await page.evaluate(() => document.querySelector('iframe.html-preview-frame').getAttribute('sandbox'));
      expect(sandbox).toContain('allow-scripts');
      expect(sandbox).not.toContain('allow-same-origin');

      // Nothing reached the host document.
      const host = await page.evaluate(() => ({
        exec: window.__qaexec,
        pwned: window.__qapwned,
        marker: !!document.querySelector('#qa-marker'),
        hostScripts: document.querySelectorAll('script').length,
      }));
      expect(host.exec).toBeUndefined();
      expect(host.pwned).toBeUndefined();
      expect(host.marker).toBe(false);

      // The CSS preview is scriptless by attribute, too.
      const cssSandbox = await page.evaluate(() => document.querySelector('iframe.css-preview-frame').getAttribute('sandbox'));
      expect(cssSandbox).toBe('');
      expect(cssSandbox).not.toContain('allow-scripts');
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // QA-S2-07: a reload restores no rendered output
    // -----------------------------------------------------------------
    test('QA-S2-07 N03: a reload restores no rendered output (the model is in-memory only)', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('q1', 'javascript', "console.log('RELOAD-LOG');\nreturn 42;"),
          cell('q2', 'markdown', '# RELOAD-MD'),
          cell('q3', 'html', '<div>RELOAD</div>'),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);
      for (let i = 0; i < 3; i++) await h.runCell(page, i);
      await expect(page.locator('.notebook-cell').nth(0).locator('.cell-output')).toContainText('Out: 42');

      await page.reload({ timeout: 60000 });
      await h.waitForApp(page);

      const after = await page.evaluate(() => ({
        outputs: document.querySelectorAll('.cell-output *').length,
        text: document.querySelector('.cell-output').textContent,
        scripts: document.querySelectorAll('.cell-output script').length,
      }));
      expect(after.outputs).toBe(0);
      expect(after.text).toBe('');
      expect(after.scripts).toBe(0);
      mon.expectNone();
    });
  });
}
