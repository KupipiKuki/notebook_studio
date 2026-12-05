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
        'Failed to load resource', 'net::ERR', 'NS_ERROR',
      ]);
      const pageErrors = [];
      const consoleErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e && e.message ? e.message : String(e)));
      page.on('console', (m) => {
        if (m.type() === 'error') consoleErrors.push(m.text());
      });

      let blockCdn = true;
      await page.route('**/codemirror/**', (route) => (
        blockCdn ? route.abort() : route.continue()
      ));

      const seeded = JSON.stringify(h.soloWorkspace());
      await h.seedStorage(page, { np_notebook_state: seeded });
      await page.goto(appUrl, { timeout: 60000 });

      const panel = page.locator('#dependencyFailure');
      await expect(panel).toBeVisible({ timeout: 15000 });
      await expect(panel).toHaveAttribute('role', 'alert');
      await expect(panel).toContainText('CodeMirror could not be loaded');
      await expect(panel).toContainText('network access on first load');
      await expect(panel).toContainText('No notebook was opened');
      await expect(panel).toContainText('browser storage was not modified');

      // No editor or notebook DOM was initialized.
      expect(await page.locator('.CodeMirror').count()).toBe(0);
      expect(await page.locator('.notebook-cell').count()).toBe(0);

      // Storage is byte-identical to the seed; no theme/layout key was written.
      const storage = await page.evaluate(() => ({
        keys: Object.keys(localStorage).sort(),
        state: localStorage.getItem('np_notebook_state'),
      }));
      expect(storage.keys).toEqual(['np_notebook_state']);
      expect(storage.state).toBe(seeded);

      // The only console noise is the deliberate blocked-resource failure;
      // the app itself must not throw.
      expect(pageErrors).toEqual([]);
      const unexpectedConsole = consoleErrors.filter((text) =>
        !/Failed to load resource|net::ERR|NS_ERROR|Load failed/i.test(text));
      expect(unexpectedConsole).toEqual([]);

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

    // Every external script/stylesheet URL is HTTPS and pinned; no floating tag.
    const urls = [];
    const re = /(?:src|href)="(https:\/\/[^"]+)"/g;
    let match;
    while ((match = re.exec(app)) !== null) urls.push(match[1]);
    expect(urls.length).toBeGreaterThan(10);
    for (const url of urls) {
      expect(url, url).toMatch(/^https:\/\//);
      expect(url, url).not.toMatch(/@latest|\/latest\/|\/master\/|\/main\//);
      // Google Fonts preconnect/CSS are unversioned by design and only affect
      // typography; every script/stylesheet that carries code is pinned.
      if (url.indexOf('fonts.googleapis.com') === -1 &&
          url.indexOf('fonts.gstatic.com') === -1) {
        expect(url, url).toMatch(/\/(\d+\.\d+\.\d+|v\d+\.\d+\.\d+)\//);
      }
    }

    // Exact pinned inventory (whole dependency set).
    for (const pin of [
      'codemirror/5.65.16/codemirror.min.js',
      'codemirror/5.65.16/mode/python/python.min.js',
      'codemirror/5.65.16/mode/javascript/javascript.min.js',
      'codemirror/5.65.16/mode/markdown/markdown.min.js',
      'js-yaml/4.1.0/js-yaml.min.js',
      'marked/12.0.2/marked.min.js',
      'dompurify/3.5.1/purify.min.js',
      'pyodide/v0.25.1/full/pyodide.js',
      'sql.js/1.10.3/sql-wasm.js',
    ]) {
      expect(app, pin).toContain(pin);
    }
    expect(app).toContain('fonts.googleapis.com/css2?family=Inter');

    // Phase decision: no SRI attributes and no top-level CSP meta (the only CSP
    // is the intentional meta inside the sandboxed JavaScript runner's srcdoc).
    // Documented against file:// portability; pins remain the control.
    expect(app).not.toMatch(/\sintegrity="sha(256|384|512)-/);
    const beforeFirstScript = app.slice(0, app.indexOf('<script'));
    expect(beforeFirstScript).not.toContain('Content-Security-Policy');
    expect((app.match(/http-equiv="Content-Security-Policy"/g) || []).length).toBe(1);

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
