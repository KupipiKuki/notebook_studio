// Phase 5 P5-C dependency resilience and CI (docs/remediation/Notebook_Studio_Phase5_Handoff.md §7).
// S6-15 runs on file:// and loopback HTTP (Chromium + Firefox, fresh contexts);
// S6-16/S6-19 are origin-independent source/document/workflow guards.
// NB_APP_PATH points the runtime rows and the app inventory at a prior-batch
// control; docs/workflow guards always read the current repository.

import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const appPath = h.APP_PATH;

function read(rel) {
  return fs.readFileSync(path.resolve(repo, rel), 'utf8');
}

for (const origin of ORIGINS) {
  test.describe(`phase5c-dependency @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S6-15: a missing essential CDN fails closed and non-destructively.
    // ---------------------------------------------------------------
    test('S6-15: missing CodeMirror shows the dependency panel and leaves storage untouched', async ({ page }) => {
      const mon = h.trackErrors(page, origin, [
        'Failed to load resource', 'net::ERR', 'NS_ERROR', 'Load failed',
      ]);
      const pageErrors = [];
      const consoleErrors = [];
      const failedRequests = [];
      page.on('pageerror', (e) => pageErrors.push(e && e.message ? e.message : String(e)));
      page.on('console', (m) => {
        if (m.type() === 'error') {
          const loc = m.location ? m.location() : null;
          consoleErrors.push({ text: m.text(), url: (loc && loc.url) || '' });
        }
      });
      page.on('requestfailed', (r) => failedRequests.push(r.url()));

      // QA-P5C-01: prove the guard is source-ordered before loadState().
      const appSource = fs.readFileSync(appPath, 'utf8');
      const guardIndex = appSource.indexOf("typeof window.CodeMirror === 'undefined'");
      const loadStateIndex = appSource.indexOf('loadState();');
      expect(guardIndex).toBeGreaterThan(-1);
      expect(loadStateIndex).toBeGreaterThan(-1);
      expect(guardIndex).toBeLessThan(loadStateIndex);

      let blockCdn = true;
      await page.route('**/codemirror/**', (route) => (
        blockCdn ? route.abort() : route.continue()
      ));

      // QA-P5C-01: seed and instrument in one init script. Any write the app
      // performs after boot is recorded; the seed write itself is not counted.
      const seeded = JSON.stringify(h.soloWorkspace());
      await page.addInitScript((state) => {
        if (window.parent !== window) return;
        window.__storageWrites = [];
        const realSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function(key, value) {
          window.__storageWrites.push(String(key));
          return realSetItem.call(this, key, value);
        };
        if (localStorage.getItem('np_notebook_state') === null) {
          realSetItem.call(localStorage, 'np_notebook_state', state);
        }
      }, seeded);
      await page.goto(appUrl, { timeout: 60000 });

      const panel = page.locator('#dependencyFailure');
      await expect(panel).toBeVisible({ timeout: 15000 });
      await expect(panel).toHaveAttribute('role', 'alert');
      await expect(panel).toContainText('CodeMirror could not be loaded');
      await expect(panel).toContainText('network access on first load');
      await expect(panel).toContainText('No notebook was opened');
      await expect(panel).toContainText('browser storage was not modified');

      // QA-P5C-06: the panel owns focus and the rest of the document is inert.
      await expect(panel).toBeFocused();
      const focusState = await page.evaluate(() => {
        const p = document.getElementById('dependencyFailure');
        let inertSiblings = 0;
        for (const el of document.body.children) {
          if (el !== p && el.tagName !== 'SCRIPT' && el.hasAttribute('inert')) inertSiblings++;
        }
        const btn = document.getElementById('btnNewNotebook');
        if (btn) btn.focus();
        return {
          active: document.activeElement === p,
          inertSiblings: inertSiblings,
          backgroundFocusable: document.activeElement === btn,
        };
      });
      expect(focusState.active).toBe(true);
      expect(focusState.inertSiblings).toBeGreaterThan(0);
      expect(focusState.backgroundFocusable).toBe(false);
      await page.keyboard.press('Tab');
      await expect(panel).toBeFocused();

      // No editor or notebook DOM was initialized.
      expect(await page.locator('.CodeMirror').count()).toBe(0);
      expect(await page.locator('.notebook-cell').count()).toBe(0);

      // QA-P5C-01: the guard performed no storage write at all.
      const storage = await page.evaluate(() => ({
        writes: window.__storageWrites.slice(),
        keys: Object.keys(localStorage).sort(),
        state: localStorage.getItem('np_notebook_state'),
      }));
      expect(storage.writes).toEqual([]);
      expect(storage.keys).toEqual(['np_notebook_state']);
      expect(storage.state).toBe(seeded);

      // QA-P5C-02: the only console noise is the blocked CodeMirror resource.
      // Correlate by message location (or text) rather than a loose substring.
      expect(pageErrors).toEqual([]);
      expect(failedRequests.some((url) => /codemirror/i.test(url))).toBe(true);
      for (const entry of consoleErrors) {
        expect(entry.text + ' ' + entry.url, JSON.stringify(entry)).toMatch(/codemirror/i);
      }

      // Restoring the dependency and reloading boots the seeded notebook.
      blockCdn = false;
      await page.reload({ timeout: 60000 });
      await h.waitForApp(page);
      await expect(panel).toBeHidden();
      await expect(page.locator('.notebook-cell').first()).toBeVisible();
      await expect(page.locator('.tab-item.active .tab-name')).toHaveText('solo.nb');

      mon.expectNone();
    });
  });
}

test.describe('phase5c-static-guards', () => {
  // ---------------------------------------------------------------
  // S6-16: dependency inventory, pinned versions and integrity decision.
  // ---------------------------------------------------------------
  test('S6-16: CDN inventory is pinned and the SRI/CSP decision is documented', () => {
    const app = fs.readFileSync(appPath, 'utf8');

    // The boot guard and its visible, non-destructive panel exist.
    expect(app).toContain("typeof window.CodeMirror === 'undefined'");
    expect(app).toContain('id="dependencyFailure"');
    expect(app).toContain('Editor dependency unavailable');
    expect(app).toContain('No notebook was opened and browser storage was not modified');

    // QA-P5C-03: the exact external tag set is pinned (not a subset). Any new,
    // removed, re-pinned or reordered dependency fails this equality.
    const expectedTagUrls = [
      'https://fonts.googleapis.com',
      'https://fonts.gstatic.com',
      'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:ital,wght@0,400;0,500;0,600;1,400&display=swap',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/codemirror.min.css',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/codemirror.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/mode/python/python.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/mode/javascript/javascript.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/mode/xml/xml.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/mode/css/css.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/mode/htmlmixed/htmlmixed.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/mode/yaml/yaml.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/mode/sql/sql.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/mode/markdown/markdown.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/addon/edit/closebrackets.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/addon/edit/matchbrackets.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/addon/comment/comment.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/js-yaml/4.1.0/js-yaml.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/marked/12.0.2/marked.min.js',
      'https://cdnjs.cloudflare.com/ajax/libs/dompurify/3.5.1/purify.min.js',
    ];
    const tagUrls = [];
    const tagRe = /(?:src|href)="(https:\/\/[^"]+)"/g;
    let tagMatch;
    while ((tagMatch = tagRe.exec(app)) !== null) tagUrls.push(tagMatch[1]);
    expect(tagUrls.slice().sort()).toEqual(expectedTagUrls.slice().sort());

    // Every HTTPS reference in the whole file (tags, lazy loaders and loader
    // prefixes) must stay inside the pinned allowlist. This catches a URL added
    // anywhere, not just in the tag scan above.
    const allowedUrl = [
      /^https:\/\/fonts\.googleapis\.com(\/css2\?[^"']+)?$/,
      /^https:\/\/fonts\.gstatic\.com$/,
      /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/codemirror\/5\.65\.16\//,
      /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/js-yaml\/4\.1\.0\//,
      /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/marked\/12\.0\.2\//,
      /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/dompurify\/3\.5\.1\//,
      /^https:\/\/cdn\.jsdelivr\.net\/pyodide\/v0\.25\.1\//,
      /^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/sql\.js\/1\.10\.3\//,
    ];
    const httpsRefs = app.match(/https:\/\/[^\s'"<>)]+/g) || [];
    expect(httpsRefs.length).toBeGreaterThan(15);
    for (const ref of httpsRefs) {
      expect(allowedUrl.some((re) => re.test(ref)), ref).toBe(true);
      expect(ref, ref).not.toMatch(/@latest|\/latest\/|\/master\/|\/main\//);
    }

    // Lazy loaders carry the same pins (they are JS strings, not tag URLs).
    expect(app).toContain("script.src = 'https://cdn.jsdelivr.net/pyodide/v0.25.1/full/pyodide.js';");
    expect(app).toContain("await loadScriptOnce('https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js');");
    expect(app).toContain("return 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/' + file;");

    // Phase decision: no SRI attributes and no top-level CSP meta. The app has
    // exactly two intentional CSP policies inside srcdoc documents (the CSS
    // preview iframe, whose meta is literal source, and the sandboxed
    // JavaScript runner, whose meta is escaped inside a JS string). Neither is
    // a document-level CSP for the app itself.
    expect(app).not.toMatch(/\sintegrity="sha(256|384|512)-/);
    const beforeFirstScript = app.slice(0, app.indexOf('<script'));
    expect(beforeFirstScript).not.toContain('Content-Security-Policy');
    expect((app.match(/Content-Security-Policy/g) || []).length).toBe(2);

    const trust = read('docs/security/Notebook_Studio_Trust_Model.md');
    for (const marker of [
      '## 7. Phase 5',
      'CodeMirror',
      '5.65.16',
      'js-yaml 4.1.0',
      'marked 12.0.2',
      'DOMPurify 3.5.1',
      'Pyodide 0.25.1',
      'sql.js 1.10.3',
      'SRI',
      'CSP',
      'file://',
      'no offline-execution claim',
    ]) {
      expect(trust, marker).toContain(marker);
    }
    // QA-P5C-04: pin the decision text itself, not just the words SRI/CSP.
    expect(trust).toContain('Subresource Integrity and a strict Content-Security-Policy are **evaluated but not adopted**');
    expect(trust).toContain('Any SRI/CSP adoption is separate, separately tested work');
    expect(trust).not.toMatch(/(?:SRI|CSP)[^\n]{0,120}\bADOPTED\b/);

    const record = read('docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md');
    for (const marker of [
      '## 3. Batch P5-C',
      'Dependency inventory',
      'SRI',
      'CSP',
      'offline',
    ]) {
      expect(record, marker).toContain(marker);
    }
    expect(record).toMatch(/SRI and a\s+top-level CSP are \*\*not adopted\*\*/);
    expect(record).not.toMatch(/(?:SRI|CSP)[^\n]{0,120}\bADOPTED\b/);
  });

  // ---------------------------------------------------------------
  // S6-19: CI runs syntax + the full suite and uploads the report.
  // ---------------------------------------------------------------
  test('S6-19: workflow covers syntax, the full Chromium/Firefox suite and artifacts', () => {
    const workflow = read('.github/workflows/playwright.yml');
    expect(workflow).toContain('node tests/check-inline-syntax.mjs');
    // Full suite, not a spec subset.
    expect(workflow).toMatch(/run:\s*npx playwright test\s*$/m);
    expect(workflow).not.toMatch(/run:\s*npx playwright test\s+tests\//);
    expect(workflow).toContain('chromium firefox');
    expect(workflow).toContain('upload-artifact@v4');
    expect(workflow).toContain('playwright-report/');
    expect(workflow).toContain('if: ${{ !cancelled() }}');

    // Live GitHub Actions execution is environment-blocked; the workflow file
    // and the same commands are verified locally and recorded in the record.
    const record = read('docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md');
    expect(record).toContain('environment-blocked');
  });
});
