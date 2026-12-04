// Phase 2 P2-A security matrix (docs/remediation/Notebook_Studio_Phase2A_Handoff.md §8).
// Rows S2-01..S2-11 run on both file:// and loopback HTTP; S2-12 is an
// origin-independent static source guard.
//
// Labeled test doubles used in this suite (per the Phase 2 handoff §0/§7):
//   - h.installSqlDouble      (fake sql.js engine — renderer-path double)
//   - h.installPyodideDouble  (fake Pyodide runtime — renderer-path double)
//   - clipboard stub in S2-08 (clipboard API boundary)
// All other interactions drive the real application UI. No .skip/.only:
// a blocked environment item is reported as blocked, never passed.

import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

// --- Synthetic fixtures (handoff §8.1) -------------------------------------

function cell(id, language, content) {
  return { id, type: language === 'markdown' ? 'markdown' : 'code', language, content, executionCount: null };
}

function workspace(cells, id = 'nbP') {
  return { activeId: id, notebooks: [{ id, name: 'phase2.nb', cells }] };
}

function twoNotebookWorkspace(cellsP, cellsQ) {
  return {
    activeId: 'nbP',
    notebooks: [
      { id: 'nbP', name: 'phase2.nb', cells: cellsP },
      { id: 'nbQ', name: 'other.nb', cells: cellsQ },
    ],
  };
}

for (const origin of ORIGINS) {
  test.describe(`phase2-security @${origin}`, () => {
    let appUrl;

    // QA/QC hardening (QA-P2A-04): the application loads CodeMirror, js-yaml,
    // marked and DOMPurify from CDNs, so the page-load budget must tolerate
    // CDN latency. The default 30 s per-test timeout dominated the wider
    // page.goto timeout and made the --repeat-each=5 stability run flaky
    // (3 firefox load timeouts in the QA/QC run). This only widens the
    // time budget; no assertion is relaxed, skipped or removed.
    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // -----------------------------------------------------------------
    // S2-01 (N02): CSS cells never style the host document AND the preview
    // actually applies the cell CSS inside the sandboxed iframe
    // (QA-P2A-01 remediation coverage: a <style> in the preview <head>,
    // applied, with no cell text becoming body markup).
    // -----------------------------------------------------------------
    test('S2-01 N02: CSS preview is an isolated sandboxed scriptless iframe that applies the stylesheet; host is untouched', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const cssSrc = [
        'body { background-color: rgb(255,0,0) !important; }',
        '#toastMessage { display:none !important; }',
        '#css-preview-sample { color: rgb(1,2,3); font-style: italic; }',
        '<script>window.__s2xss=1</' + 'script>',
        '<img src=x onerror="window.__s2xss=2">',
      ].join('\n');
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(twoNotebookWorkspace(
          [cell('p1', 'css', cssSrc)],
          [cell('q1', 'markdown', '# Other')]
        )),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0);
      await expect(page.locator('.cell-output iframe.css-preview-frame')).toHaveCount(1);

      const frameInfo = await page.evaluate(() => {
        const f = document.querySelector('iframe.css-preview-frame');
        return { sandbox: f.getAttribute('sandbox'), srcdoc: f.getAttribute('srcdoc') };
      });
      expect(frameInfo.sandbox).toBe('');
      expect(frameInfo.sandbox).not.toContain('allow-scripts');
      expect(frameInfo.srcdoc).toContain('rgb(255,0,0)');
      expect(frameInfo.srcdoc).toContain("default-src 'none'");

      const host = await page.evaluate(() => ({
        bg: getComputedStyle(document.body).backgroundColor,
        toastDisplay: getComputedStyle(document.getElementById('toastMessage')).display,
        markerStyles: Array.from(document.querySelectorAll('style'))
          .filter((s) => s.textContent.includes('rgb(255,0,0)') || s.textContent.includes('#toastMessage')).length,
      }));
      expect(host.bg).not.toBe('rgb(255, 0, 0)');
      expect(host.toastDisplay).not.toBe('none');
      expect(host.markerStyles).toBe(0);

      // QA-P2A-01: the stylesheet is really APPLIED inside the preview —
      // the sample target reflects the cell CSS and the preview body is
      // styled — and no cell text became body markup or an element.
      const inner = page.locator('.cell-output').first().frameLocator('iframe.css-preview-frame');
      await expect(inner.locator('#css-preview-sample')).toHaveText('Sample CSS Target BoxThis element reflects the stylesheet defined in this cell.');
      const preview = await inner.locator('#css-preview-sample').evaluate((el) => {
        const doc = el.ownerDocument;
        const sampleStyle = getComputedStyle(el);
        const bodyChildren = Array.from(doc.body.children).map((c) => c.tagName + (c.id ? '#' + c.id : ''));
        return {
          sampleColor: sampleStyle.color,
          sampleFontStyle: sampleStyle.fontStyle,
          bodyBg: getComputedStyle(doc.body).backgroundColor,
          bodyText: doc.body.textContent,
          bodyChildren,
          headStyles: doc.querySelectorAll('head style').length,
          styleTexts: Array.from(doc.querySelectorAll('style')).map((s) => s.textContent),
          scripts: doc.querySelectorAll('script').length,
          imgs: doc.querySelectorAll('img').length,
          onErrorImgs: Array.from(doc.querySelectorAll('img')).filter((i) => i.getAttribute('onerror')).length,
          iframes: doc.querySelectorAll('iframe,object,embed').length,
        };
      });
      expect(await inner.locator('body').evaluate((el) => el.ownerDocument.defaultView.__s2xss)).toBeUndefined();
      expect(preview.sampleColor).toBe('rgb(1, 2, 3)');
      expect(preview.sampleFontStyle).toBe('italic');
      expect(preview.bodyBg).toBe('rgb(255, 0, 0)');
      // Two stylesheets in the preview <head>: the fixed chrome and the cell
      // CSS (the cell's text — including the markup payload — never became
      // elements or body text).
      expect(preview.headStyles).toBe(2);
      expect(preview.styleTexts[1]).toContain('rgb(255,0,0)');
      expect(preview.styleTexts[1]).toContain('#css-preview-sample');
      expect(preview.styleTexts[1]).toContain('window.__s2xss=1'); // inert CSS text
      expect(preview.bodyText).not.toContain('background-color');
      expect(preview.bodyText).not.toContain('#toastMessage');
      expect(preview.bodyText).not.toContain('script');
      expect(preview.bodyChildren).toEqual(['DIV#css-preview-sample']);
      expect(preview.scripts).toBe(0);
      expect(preview.imgs).toBe(0);
      expect(preview.onErrorImgs).toBe(0);
      expect(preview.iframes).toBe(0);

      // Tab switch away and back: the CSS preview is re-created in the
      // isolated iframe and the host stays unaffected.
      await h.switchToTab(page, 1);
      await h.switchToTab(page, 0);
      await expect(page.locator('.cell-output iframe.css-preview-frame')).toHaveCount(1);
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).not.toBe('rgb(255, 0, 0)');
      expect(await page.evaluate(() => getComputedStyle(document.getElementById('toastMessage')).display)).not.toBe('none');
      const sample2 = page.locator('.cell-output').first().frameLocator('iframe.css-preview-frame');
      expect(await sample2.locator('#css-preview-sample').evaluate((el) => getComputedStyle(el).color)).toBe('rgb(1, 2, 3)');
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-02 (N02/N03): HTML preview sandbox keeps scripts inside the iframe
    // -----------------------------------------------------------------
    test('S2-02 N02/N03: HTML cell scripts run only inside the sandboxed iframe; companion CSS stays inside', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const htmlSrc = '<script>\n  try { parent.__pwned = 1; } catch (e) {}\n</' + 'script>\n<div id="html-marker">HTML-MARKER</div>';
      const cssSrc = 'body { --css-marker: 1; } #html-marker { color: rgb(1,2,3); }';
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('p1', 'html', htmlSrc),
          cell('p2', 'css', cssSrc),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0); // HTML cell
      const frame = page.locator('.notebook-cell').nth(0).locator('iframe.html-preview-frame');
      await expect(frame).toHaveCount(1);

      const sandboxAttr = await page.evaluate(() => document.querySelector('iframe.html-preview-frame').getAttribute('sandbox'));
      expect(sandboxAttr).toContain('allow-scripts');
      expect(sandboxAttr).not.toContain('allow-same-origin');

      expect(await page.evaluate(() => window.__pwned)).toBeUndefined();

      const host = await page.evaluate(() => ({
        markerInHost: !!document.querySelector('#html-marker'),
        cssMarker: getComputedStyle(document.body).getPropertyValue('--css-marker'),
      }));
      expect(host.markerInHost).toBe(false);
      expect(host.cssMarker).toBe('');

      // Companion CSS applies INSIDE the iframe only.
      const inner = page.locator('.notebook-cell').nth(0).frameLocator('iframe.html-preview-frame');
      await expect(inner.locator('#html-marker')).toHaveText('HTML-MARKER');
      expect(await inner.locator('#html-marker').evaluate((el) => getComputedStyle(el).color)).toBe('rgb(1, 2, 3)');

      // AUD-P2A-01 regression: the companion CSS keeps its own intact
      // <style> wrapper tags, so the preview head holds the companion
      // stylesheet AND the chrome stylesheet (not a merged one), and the
      // html/body chrome reset (white card, no margin, no scrollbars)
      // still applies. On the pre-fix app these compute to 1 style,
      // margin 8px, transparent background, overflow visible.
      const chromeReset = await inner.locator('body').evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          headStyles: el.ownerDocument.querySelectorAll('head style').length,
          margin: s.margin,
          background: s.backgroundColor,
          overflow: s.overflow,
        };
      });
      expect(chromeReset.headStyles).toBe(2);
      expect(chromeReset.margin).toBe('0px');
      expect(chromeReset.background).toBe('rgb(255, 255, 255)');
      expect(chromeReset.overflow).toBe('hidden');
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-03 (N12): Markdown sanitization strips active content
    // -----------------------------------------------------------------
    test('S2-03 N12: Markdown XSS payload is sanitized in the rendered output', async ({ page }) => {
      const mon = h.trackErrors(page, origin, [
        // Environmental noise from the deliberately broken <img src=x> test
        // payload: the sanitizer keeps the img but strips onerror, so the
        // browser logs a failed resource load (file:// only). Not an app error.
        'ERR_FILE_NOT_FOUND',
      ]);
      const mdSrc = [
        '# MD-TITLE',
        '',
        '<img src=x onerror="window.__mdxss=1">',
        '',
        '<' + 'script>window.__mdxss=2</' + 'script>',
        '',
        '[x](javascript:window.__mdxss=3)',
      ].join('\n');
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(workspace([cell('p1', 'markdown', mdSrc)])) });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0);
      await expect(page.locator('.notebook-cell').nth(0).locator('.markdown-rendered-view h1')).toHaveText('MD-TITLE');

      expect(await page.evaluate(() => window.__mdxss)).toBeUndefined();
      const checks = await page.evaluate(() => {
        const box = document.querySelector('.notebook-cell .cell-output');
        return {
          scripts: box.querySelectorAll('script').length,
          onErrorImgs: Array.from(box.querySelectorAll('img')).filter((i) => i.getAttribute('onerror')).length,
          jsLinks: Array.from(box.querySelectorAll('a')).filter((a) => (a.getAttribute('href') || '').toLowerCase().indexOf('javascript:') === 0).length,
        };
      });
      expect(checks.scripts).toBe(0);
      expect(checks.onErrorImgs).toBe(0);
      expect(checks.jsLinks).toBe(0);
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-04 (N12): Markdown fails closed (production and restore)
    // -----------------------------------------------------------------
    test('S2-04 N12: Markdown fails closed when DOMPurify is unavailable (run and restore)', async ({ page }) => {
      const mon = h.trackErrors(page, origin);

      // (a) fail-closed production
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(workspace([cell('p1', 'markdown', '<b>BOLD</b>')])) });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);
      await page.evaluate(() => { window.DOMPurify = undefined; });
      await h.runCell(page, 0);

      const out0 = page.locator('.notebook-cell').nth(0).locator('.cell-output');
      await expect(out0).toContainText('Markdown output withheld');
      expect(await page.evaluate(() => !!document.querySelector('.cell-output b'))).toBe(false);
      expect(await out0.textContent()).toContain('<b>BOLD</b>'); // escaped source shown as text
      expect(await h.errorCount(page)).toBeGreaterThanOrEqual(1);
      mon.expectNone();
    });

    test('S2-04b N12: restored Markdown is re-sanitized (fail-closed restore)', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(twoNotebookWorkspace(
          [cell('p1', 'markdown', '<b>RESTORE</b>')],
          [cell('q1', 'markdown', '# Other')]
        )),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0);
      await expect(page.locator('.notebook-cell').nth(0).locator('.markdown-rendered-view b')).toHaveText('RESTORE');

      // Remove the sanitizer, then force a re-render via tab switch.
      await page.evaluate(() => { window.DOMPurify = undefined; });
      await h.switchToTab(page, 1);
      await h.switchToTab(page, 0);

      expect(await page.evaluate(() => !!document.querySelector('.cell-output b'))).toBe(false);
      await expect(page.locator('.notebook-cell').nth(0).locator('.cell-output')).toContainText('<b>RESTORE</b>');
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-05 (N03): HTML previews are not auto-restored; CSS previews are
    // -----------------------------------------------------------------
    test('S2-05 N03: HTML preview becomes a placeholder on restore; CSS preview is re-created', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(twoNotebookWorkspace(
          [
            cell('p1', 'html', '<div id="s2-marker">S2</div>'),
            cell('p2', 'css', '#s2-marker { color: rgb(9,8,7); }'),
          ],
          [cell('q1', 'markdown', '# Other')]
        )),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0); // HTML
      await expect(page.locator('.notebook-cell').nth(0).locator('iframe.html-preview-frame')).toHaveCount(1);
      await h.runCell(page, 1); // CSS
      await expect(page.locator('.notebook-cell').nth(1).locator('iframe.css-preview-frame')).toHaveCount(1);

      await h.switchToTab(page, 1);
      await h.switchToTab(page, 0);

      // HTML: placeholder, no iframe, no raw code.
      const htmlOut = page.locator('.notebook-cell').nth(0).locator('.cell-output');
      await expect(htmlOut.locator('iframe.html-preview-frame')).toHaveCount(0);
      await expect(htmlOut.locator('.output-html-placeholder')).toHaveText('HTML preview not restored. Run the cell to preview.');
      expect(await htmlOut.textContent()).not.toContain('s2-marker');

      // CSS: sandboxed preview re-created.
      await expect(page.locator('.notebook-cell').nth(1).locator('iframe.css-preview-frame')).toHaveCount(1);

      // Neither cell styled the host.
      expect(await page.evaluate(() =>
        Array.from(document.querySelectorAll('style')).filter((s) => s.textContent.includes('s2-marker')).length
      )).toBe(0);
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-06 (N03): standalone HTML export is static and inert
    // -----------------------------------------------------------------
    test('S2-06 N03: exported standalone HTML contains no active content', async ({ page }) => {
      const mon = h.trackErrors(page, origin, [
        // Environmental noise from the deliberately broken <img src=x> payloads
        // (HTML cell inside the sandboxed iframe, sanitized Markdown in the
        // host): failed resource loads, never app errors.
        'ERR_FILE_NOT_FOUND',
        'Not allowed to load local resource',
        'may not load or link to',
      ]);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('p1', 'html', '<script>window.__exscript = 1;</' + 'script>\n<img src=x onerror="window.__eximg=1">\n<div>EX-HTML</div>'),
          cell('p2', 'css', ':root { --exportcss: 1; }\n.exportcss-target { color: rgb(9,8,7); }'),
          cell('p3', 'markdown', '**bold**\n\n<img src=x onerror="window.__exmd=1">'),
          cell('p4', 'javascript', "return '<b>JS-OUT</b>';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      for (let i = 0; i < 4; i++) {
        await h.runCell(page, i);
      }
      await expect(page.locator('.notebook-cell').nth(2).locator('.markdown-rendered-view strong')).toHaveText('bold');
      await expect(page.locator('.notebook-cell').nth(3).locator('.cell-output')).toContainText('Out:');

      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportHtml');
      });
      expect(dl.name).toBe('phase2-export.html');

      // The escaped source is still present.
      expect(dl.bytes).toContain('&lt;script&gt;');
      // Remove all <code>…</code> source blocks, then the remainder must be inert.
      const remainder = dl.bytes.replace(/<code>[\s\S]*?<\/code>/g, '');
      expect(remainder).not.toContain('<script');
      expect(remainder).not.toContain('<iframe');
      expect(remainder.toLowerCase()).not.toContain('onerror=');
      expect(remainder.toLowerCase()).not.toContain('javascript:');
      expect(remainder).not.toContain('--exportcss');
      // Sanitized Markdown output and the omission notes are present.
      expect(remainder).toContain('<strong>bold</strong>');
      expect(remainder).toContain('HTML preview omitted from static export.');
      expect(remainder).toContain('CSS preview omitted from static export.');
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-07 (N03): JSON export carries persisted fields only
    // -----------------------------------------------------------------
    test('S2-07 N03: JSON export and storage contain only persisted cell fields', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('p1', 'javascript', "console.log('S2-LOG');\nreturn 42;"),
          cell('p2', 'json', '{\n  "a": 1\n}'),
          cell('p3', 'markdown', '# MD'),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      for (let i = 0; i < 3; i++) {
        await h.runCell(page, i);
      }
      await expect(page.locator('.notebook-cell').nth(0).locator('.cell-output')).toContainText('Out: 42');

      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      });
      const parsed = JSON.parse(dl.bytes);
      expect(Object.keys(parsed).sort()).toEqual(['cells', 'format', 'formatVersion', 'id', 'name']);
      // Key-level transience (QA-P2A-08): exactly the persisted key set, and
      // no transient key on any cell (replaces the brittle whole-download
      // substring ban).
      const TRANSIENT_KEYS = ['output', 'outputModel', 'lastExecutionTime', 'isEditingMd'];
      parsed.cells.forEach((c) => {
        expect(Object.keys(c).sort()).toEqual(['content', 'executionCount', 'id', 'language', 'type']);
        TRANSIENT_KEYS.forEach((k) => expect(k in c).toBe(false));
      });

      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.schemaVersion).toBe(1);
      stored.notebooks.forEach((nb) => {
        nb.cells.forEach((c) => {
          expect(Object.keys(c).sort()).toEqual(['content', 'executionCount', 'id', 'language', 'type']);
          TRANSIENT_KEYS.forEach((k) => expect(k in c).toBe(false));
        });
      });

      // No new np_ keys / no output persistence: every np_ key is one of the
      // documented application keys (np_theme/np_layout_width are only
      // written when their toggle is used).
      const keys = await h.storageKeys(page);
      const npKeys = keys.filter((k) => k.startsWith('np_'));
      const knownNpKeys = ['np_layout_width', 'np_notebook_state', 'np_theme'];
      npKeys.forEach((k) => expect(knownNpKeys).toContain(k));
      expect(npKeys).toContain('np_notebook_state');
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-08 (N14): the error log is data, not markup
    // -----------------------------------------------------------------
    test('S2-08 N14: error-log breakout payload stays inert; copy/dismiss use data-* events', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const payload = "XSS&#39;); window.__errxss=1; //";
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([cell('p1', 'javascript', 'throw new Error("' + payload + '");')])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0); // throws -> error log entry
      await page.locator('#statusErrorIndicator').click(); // open the error log drawer
      const list = page.locator('#errorLogList');
      await expect(list.locator('.error-log-row')).toHaveCount(1);

      expect(await page.evaluate(() => window.__errxss)).toBeUndefined();

      const rowInfo = await page.evaluate(() => {
        const row = document.querySelector('#errorLogList .error-log-row');
        const buttons = Array.from(row.querySelectorAll('button'));
        return {
          text: row.textContent,
          imgs: row.querySelectorAll('img').length,
          inlineHandlers: row.querySelectorAll('[onclick]').length,
          copyAttrs: buttons.map((b) => ({ action: b.getAttribute('data-error-action'), onclick: b.hasAttribute('onclick') })),
        };
      });
      expect(rowInfo.text).toContain(payload); // literal message text
      expect(rowInfo.imgs).toBe(0);
      expect(rowInfo.inlineHandlers).toBe(0);
      expect(rowInfo.copyAttrs.map((a) => a.action).sort()).toEqual(['copy', 'dismiss']);
      rowInfo.copyAttrs.forEach((a) => expect(a.onclick).toBe(false));

      // API-boundary double (clipboard) — labeled: avoids real clipboard permissions.
      await page.evaluate(() => {
        window.__copied = [];
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: (t) => { window.__copied.push(t); return Promise.resolve(); } },
          configurable: true,
        });
      });

      await page.locator('.error-log-copy-btn').click();
      expect(await page.evaluate(() => window.__copied.length === 1 && window.__copied[0].includes('window.__errxss'))).toBe(true);
      expect(await page.evaluate(() => window.__errxss)).toBeUndefined(); // payload did not execute

      await page.locator('.error-log-dismiss-btn').click();
      await expect(list.locator('.error-log-row')).toHaveCount(0);
      expect(await h.errorCount(page)).toBe(0);
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-09: resize messages are bounded and source-checked
    // -----------------------------------------------------------------
    test('S2-09 resize: only matching iframe sources with finite heights in [0, 20000] resize the preview', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(workspace([cell('p1', 'html', '<div>RZ</div>')])) });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0);
      await expect(page.locator('.cell-output iframe.html-preview-frame')).toHaveCount(1);
      await page.waitForTimeout(300); // let the iframe's own resize message settle

      const results = await page.evaluate(() => {
        const f = document.querySelector('iframe.html-preview-frame');
        // Firefox cannot take the opaque-origin WindowProxy in MessageEventInit;
        // defining the readonly source on the event instance is equivalent and
        // works on both browsers.
        const dispatch = (height, source) => {
          const ev = new MessageEvent('message', { data: { type: 'notebook-html-resize', height } });
          Object.defineProperty(ev, 'source', { value: source === undefined ? f.contentWindow : source });
          window.dispatchEvent(ev);
        };
        const log = [];
        for (const bad of [999999, 20001, -1, NaN, Infinity, '500']) {
          dispatch(bad);
          log.push({ h: String(bad), height: f.style.height });
        }
        dispatch(500);
        log.push({ h: '500', height: f.style.height });
        dispatch(700, window);
        log.push({ h: '700-from-window', height: f.style.height });
        dispatch(0);
        log.push({ h: '0', height: f.style.height });
        dispatch(20000);
        log.push({ h: '20000', height: f.style.height });
        return log;
      });

      const initial = results[0].height;
      for (let i = 0; i < 6; i++) {
        expect(results[i].height).toBe(initial); // rejected: unchanged
      }
      expect(results[6].height).toBe('500px'); // accepted
      expect(results[7].height).toBe('500px'); // non-iframe source rejected
      expect(results[8].height).toBe('120px'); // 0 clamps to the 120px minimum
      expect(results[9].height).toBe('20000px'); // upper bound accepted
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-10: compatibility — normal outputs render and restore as before
    // (HTML is the documented placeholder exception)
    // -----------------------------------------------------------------
    test('S2-10 compatibility: text/JSON/YAML/Markdown/CSS outputs render and restore; HTML shows the placeholder', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(twoNotebookWorkspace([
          cell('p1', 'javascript', "console.log('JS-LOG');\nreturn 1+1;"),
          cell('p2', 'json', '{\n  "a": 1\n}'),
          cell('p3', 'yaml', 'a: 1'),
          cell('p4', 'markdown', '# MD-TITLE'),
          cell('p5', 'css', '.s10 { color: rgb(1,2,3); }'),
          cell('p6', 'html', '<div>S10</div>'),
        ], [cell('q1', 'markdown', '# Other')])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      for (let i = 0; i < 6; i++) {
        await h.runCell(page, i);
      }

      const out = (i) => page.locator('.notebook-cell').nth(i).locator('.cell-output');
      await expect(out(0)).toContainText('JS-LOG');
      await expect(out(0)).toContainText('Out: 2');
      await expect(out(1)).toContainText('Valid JSON');
      await expect(out(1)).toContainText('"a": 1');
      await expect(out(2)).toContainText('Valid YAML');
      await expect(page.locator('.notebook-cell').nth(3).locator('.markdown-rendered-view h1')).toHaveText('MD-TITLE');
      await expect(out(4).locator('iframe.css-preview-frame')).toHaveCount(1);
      await expect(out(5).locator('iframe.html-preview-frame')).toHaveCount(1);

      await h.switchToTab(page, 1);
      await h.switchToTab(page, 0);

      await expect(out(0)).toContainText('JS-LOG');
      await expect(out(0)).toContainText('Out: 2');
      await expect(out(1)).toContainText('Valid JSON');
      await expect(out(1)).toContainText('"a": 1');
      await expect(out(2)).toContainText('Valid YAML');
      await expect(page.locator('.notebook-cell').nth(3).locator('.markdown-rendered-view h1')).toHaveText('MD-TITLE');
      await expect(out(4).locator('iframe.css-preview-frame')).toHaveCount(1);
      await expect(out(5).locator('iframe.html-preview-frame')).toHaveCount(0);
      await expect(out(5).locator('.output-html-placeholder')).toHaveText('HTML preview not restored. Run the cell to preview.');
      mon.expectNone();
    });

    // -----------------------------------------------------------------
    // S2-11: SQL / Pyodide renderer-path doubles (labeled) restore correctly
    // -----------------------------------------------------------------
    test('S2-11a SQL renderer-path double: table output restores after tab switch', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installSqlDouble(page); // API-boundary double (fake sql.js) — labeled
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(twoNotebookWorkspace(
          [cell('p1', 'sql', 'SELECT 1;')],
          [cell('q1', 'markdown', '# Other')]
        )),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0);
      const table = page.locator('.notebook-cell').nth(0).locator('table.sql-result-table');
      await expect(table).toHaveCount(1);
      await expect(table.locator('thead th')).toHaveText(['id', 'name']);
      await expect(table.locator('tbody td')).toHaveText(['1', 'alpha', '2', 'NULL']);

      await h.switchToTab(page, 1);
      await h.switchToTab(page, 0);

      const table2 = page.locator('.notebook-cell').nth(0).locator('table.sql-result-table');
      await expect(table2).toHaveCount(1);
      await expect(table2.locator('tbody td')).toHaveText(['1', 'alpha', '2', 'NULL']);
      mon.expectNone();
    });

    test('S2-11b Pyodide renderer-path double: stdout/return/plot output restores after tab switch', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideDouble(page); // API-boundary double (fake Pyodide) — labeled
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(twoNotebookWorkspace(
          [cell('p1', 'python', 'plt.plot([1, 2])')],
          [cell('q1', 'markdown', '# Other')]
        )),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0);
      const out = page.locator('.notebook-cell').nth(0).locator('.cell-output');
      await expect(out).toContainText('PY-STDOUT');
      await expect(out).toContainText('Out: PY-RESULT');
      const img = out.locator('.output-plot img');
      await expect(img).toHaveCount(1);
      expect(await img.getAttribute('src')).toMatch(/^data:image\/png;base64,/);

      await h.switchToTab(page, 1);
      await h.switchToTab(page, 0);

      const img2 = page.locator('.notebook-cell').nth(0).locator('.cell-output .output-plot img');
      await expect(img2).toHaveCount(1);
      expect(await img2.getAttribute('src')).toMatch(/^data:image\/png;base64,/);
      await expect(page.locator('.notebook-cell').nth(0).locator('.cell-output')).toContainText('Out: PY-RESULT');
      mon.expectNone();
    });
  });
}

// ---------------------------------------------------------------------------
// S2-12: origin-independent static source guard (reads the app file directly).
// Uses h.APP_PATH, which honors the NB_APP_PATH negative-control override.
// ---------------------------------------------------------------------------
test.describe('phase2-security static source guard', () => {
  // QA/QC hardening (QA-P2A-04): same CDN-latency budget as the origin rows.
  test.setTimeout(120000);

  test('S2-12 source guard: removed vulnerable patterns are gone; new structures are present', async () => {
    const src = readFileSync(h.APP_PATH, 'utf8');

    // Exact removed patterns (N03/N14/N02):
    expect(src.match(/\bcell\.output\b/)).toBeNull();
    expect(src.includes('outputEl.innerHTML = cell.output')).toBe(false);
    expect(src.includes('onclick="copyErrorText')).toBe(false);
    expect(src.includes('onclick="dismissError')).toBe(false);
    expect(src.includes("'<style>' + code")).toBe(false); // CSS host-injection pattern
    expect(src.includes('window.dismissError')).toBe(false);
    expect(src.includes('window.copyErrorText')).toBe(false);

    // New structures:
    expect(src.includes('cell.outputModel')).toBe(true);
    expect(src.includes('sanitizeMarkdownHtml')).toBe(true);
    expect(src.includes('renderOutputBlock')).toBe(true);
    expect(src.includes('isFinite')).toBe(true);
    expect(src.includes('20000')).toBe(true);
    expect(src.includes("iframe.sandbox = ''")).toBe(true); // scriptless CSS preview
    expect(src.includes('allow-same-origin')).toBe(false); // HTML preview never gains it
  });
});
