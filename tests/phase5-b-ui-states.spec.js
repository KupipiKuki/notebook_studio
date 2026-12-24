// Phase 5 P5-B UI-state matrix (docs/remediation/Notebook_Studio_Phase5_Handoff.md §6).
// Rows S6-08..S6-14 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts). NB_APP_PATH runs the spec against a prior-batch app for the
// negative control.
//
// All doubles are labeled test-side API boundaries (Pyodide runtime, deferred
// micropip install). No app test hooks; no .skip/.only; no fixed sleeps.

import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];
const here = path.dirname(fileURLToPath(import.meta.url));
const LARGE_PLOT_B64 = fs.readFileSync(
  path.resolve(here, 'fixtures', 'phase5-large-plot.png')).toString('base64');

function cell(id, language, content, extra = {}) {
  return {
    id,
    type: language === 'markdown' ? 'markdown' : 'code',
    language,
    content,
    executionCount: null,
    ...extra,
  };
}

function workspace(cells, id = 'nbP5B', name = 'phase5b.nb') {
  return { activeId: id, notebooks: [{ id, name, cells }] };
}

async function openWorkspace(page, appUrl, ws) {
  await h.seedStorage(page, { np_notebook_state: JSON.stringify(ws) });
  await page.goto(appUrl, { timeout: 60000 });
  await h.waitForApp(page);
}

async function ensureTheme(page, theme) {
  const current = await page.locator('html').getAttribute('data-theme');
  if (current !== theme) {
    await page.evaluate(() => document.getElementById('btnThemeToggle').click());
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  }
}

async function waitForRunEnd(page, cellIndex) {
  const prompt = page.locator('.notebook-cell').nth(cellIndex).locator('.cell-prompt');
  await expect.poll(async () => (await prompt.textContent()).trim(), { timeout: 60000 })
    .not.toBe('[*]');
}

// Labeled API-boundary double: Pyodide runtime that returns a large test plot.
async function installLargePlotDouble(page) {
  await page.addInitScript((pngB64) => {
    // API-boundary double (Pyodide runtime) — labeled per Phase 5 rules.
    window.__plotDouble = { stdout: [] };
    window.loadPyodide = async function(opts) {
      const stdout = opts && opts.stdout;
      return {
        loadPackage: async function() {},
        runPythonAsync: async function(code) {
          const src = String(code);
          if (src.indexOf('matplotlib.use') !== -1) return undefined;
          if (src.indexOf('_plt.get_fignums') !== -1) return JSON.stringify([pngB64]);
          if (src.indexOf('plt.plot') !== -1) {
            if (typeof stdout === 'function') { stdout('PLOT-STDOUT'); window.__plotDouble.stdout.push('PLOT-STDOUT'); }
            return 'PLOT-RESULT';
          }
          return undefined;
        },
      };
    };
  }, LARGE_PLOT_B64);
}

// Labeled API-boundary double: deferred/rejecting micropip install.
async function installInstallerDouble(page) {
  await page.addInitScript(() => {
    // API-boundary double (Pyodide + micropip install) — labeled per Phase 5 rules.
    window.__install = {
      calls: [], mode: 'ok', loadMode: 'ok', finish: null, fail: null, releaseLoad: null,
    };
    function makePyodide() {
      return {
        loadPackage: async function() {},
        pyimport: function(name) {
          if (String(name) !== 'micropip') return {};
          return {
            install: function(pkg) {
              const nameStr = String(pkg);
              window.__install.calls.push(nameStr);
              if (window.__install.mode === 'reject') {
                return Promise.reject(new Error('no matching distribution for ' + nameStr));
              }
              if (window.__install.mode === 'hold') {
                return new Promise(function(resolve, reject) {
                  window.__install.finish = resolve;
                  window.__install.fail = reject;
                });
              }
              return Promise.resolve();
            },
          };
        },
        runPythonAsync: async function() { return undefined; },
      };
    }
    window.loadPyodide = function() {
      if (window.__install.loadMode === 'hold') {
        return new Promise(function(resolve) {
          window.__install.releaseLoad = function() { resolve(makePyodide()); };
        });
      }
      return Promise.resolve(makePyodide());
    };
  });
}

for (const origin of ORIGINS) {
  test.describe(`phase5b-ui-states @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S6-08: theme switching preserves content, focus, scroll and choice.
    // ---------------------------------------------------------------
    test('S6-08: theme switching is persistent and non-destructive', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const cells = [];
      for (let i = 0; i < 9; i++) {
        cells.push(cell('m' + i, 'markdown', '## Section ' + i + '\n\nBody text ' + i));
      }
      cells.push(cell('js', 'javascript', 'return 1 + 1;'));
      await openWorkspace(page, appUrl, workspace(cells));
      await h.editCell(page, cells.length - 1, 'return 40 + 2;');
      const typed = await h.getCellContent(page, cells.length - 1);

      const before = await page.evaluate(() => ({
        theme: document.documentElement.getAttribute('data-theme'),
        bodyBg: getComputedStyle(document.body).backgroundColor,
        editorColor: getComputedStyle(document.querySelector('.CodeMirror')).color,
        statusColor: getComputedStyle(document.querySelector('#saveStatusText')).color,
        stored: localStorage.getItem('np_theme'),
      }));
      expect(before.theme).toBe('dark');
      expect(before.stored).toBeNull();

      // Focus a tab and scroll the workspace, then switch the theme from script
      // so focus is not moved by the click itself.
      await page.locator('#tabsList .tab-item.active').focus();
      await page.evaluate(() => { document.querySelector('.workspace').scrollTop = 120; });
      const scrollBefore = await page.evaluate(() => document.querySelector('.workspace').scrollTop);
      expect(scrollBefore).toBeGreaterThan(0);

      await page.evaluate(() => document.getElementById('btnThemeToggle').click());
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      const after = await page.evaluate(() => ({
        bodyBg: getComputedStyle(document.body).backgroundColor,
        editorColor: getComputedStyle(document.querySelector('.CodeMirror')).color,
        statusColor: getComputedStyle(document.querySelector('#saveStatusText')).color,
        stored: localStorage.getItem('np_theme'),
        scroll: document.querySelector('.workspace').scrollTop,
        focusedTab: document.activeElement.classList.contains('tab-item'),
      }));
      expect(after.bodyBg).not.toBe(before.bodyBg);
      expect(after.editorColor).not.toBe(before.editorColor);
      expect(after.statusColor).not.toBe(before.statusColor);
      expect(after.stored).toBe('light');
      expect(after.scroll).toBe(scrollBefore);
      expect(after.focusedTab).toBe(true);
      expect(await h.getCellContent(page, cells.length - 1)).toBe(typed);

      // Reload keeps the choice and the edit.
      await page.reload({ timeout: 60000 });
      await h.waitForApp(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
      expect(await page.evaluate(() => localStorage.getItem('np_theme'))).toBe('light');
      expect(await h.getCellContent(page, cells.length - 1)).toBe(typed);

      await page.evaluate(() => document.getElementById('btnThemeToggle').click());
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
      expect(await page.evaluate(() => localStorage.getItem('np_theme'))).toBe('dark');

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-09: Markdown render, edit, re-render and fail-closed sanitization.
    // ---------------------------------------------------------------
    test('S6-09: Markdown render/edit stays sanitized and fences stay code', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const fence = String.fromCharCode(96).repeat(3);
      const source = [
        '# Markdown heading',
        '',
        '- [x] done task',
        '',
        fence + 'python',
        'print("hello")',
        fence,
        '',
        fence + 'mermaid',
        'graph TD; A-->B',
        fence,
        '',
        '<img src="data:image/png;base64,' + h.TEST_PNG_B64 + '" onerror="window.__mdPwned=1">',
        '<script>window.__mdPwned=1<\/script>',
      ].join('\n');
      await openWorkspace(page, appUrl, workspace([cell('md', 'markdown', source)]));

      await h.runCell(page, 0);
      const rendered = page.locator('.markdown-rendered-view');
      await expect(rendered).toBeVisible({ timeout: 30000 });
      await expect(page.locator('.notebook-cell .cell-editor-wrap')).toBeHidden();
      await expect(rendered.locator('h1')).toHaveText('Markdown heading');
      // The fail-closed sanitizer forbids <input>, so task-list text remains but
      // its checkbox is intentionally stripped (documented security policy).
      await expect(rendered).toContainText('done task');
      expect(await rendered.locator('input').count()).toBe(0);
      const image = rendered.locator('img').first();
      await expect(image).toBeVisible();
      expect(await image.getAttribute('onerror')).toBeNull();
      expect(await image.getAttribute('src')).toContain('data:image/png;base64,');
      await expect(rendered.locator('pre code').first()).toContainText('print("hello")');
      await expect(rendered.locator('pre code').nth(1)).toContainText('graph TD; A-->B');
      expect(await rendered.locator('.mermaid').count()).toBe(0);
      expect(await rendered.locator('.katex').count()).toBe(0);
      expect(await rendered.locator('script').count()).toBe(0);
      expect(await page.evaluate(() => window.__mdPwned)).toBeUndefined();

      // Double-click to edit: editor reappears and focuses; rerun collapses it.
      await rendered.dblclick();
      await expect(page.locator('.notebook-cell .cell-editor-wrap')).toBeVisible();
      await h.editCell(page, 0, '# Changed heading\n\nNew body.');
      await h.runCell(page, 0);
      await expect(rendered.locator('h1')).toHaveText('Changed heading', { timeout: 30000 });
      await expect(page.locator('.notebook-cell .cell-editor-wrap')).toBeHidden();
      expect(await page.evaluate(() => window.__mdPwned)).toBeUndefined();

      // The rendered output survives a theme change and stays sanitized.
      await ensureTheme(page, 'light');
      await expect(rendered.locator('h1')).toHaveText('Changed heading');
      expect(await rendered.locator('script').count()).toBe(0);

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-10: inspector empty and populated states, readable in both themes.
    // ---------------------------------------------------------------
    test('S6-10: inspector empty/populated refresh is readable in both themes', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const alpha = { name: 'alpha', lang: 'python', type: 'int', preview: '1' };
      const beta = { name: 'beta', lang: 'python', type: 'str', preview: "'two'" };
      const slow = { name: 'slow', lang: 'python', type: 'int', preview: '99' };
      const fast = { name: 'fast', lang: 'python', type: 'int', preview: '7' };
      await h.installPyodideQueueDouble(page, {
        snapshots: [
          { name: 'empty', delay: 0, vars: [] },
          { name: 'filled', delay: 0, vars: [alpha, beta] },
          { name: 'slow', delay: 300, vars: [slow] },
          { name: 'fast', delay: 0, vars: [fast] },
        ],
      });
      await openWorkspace(page, appUrl, workspace([cell('py', 'python', 'return 1')]));
      // Load the runtime so the inspector has a Python instance to introspect.
      await h.runCell(page, 0);
      await waitForRunEnd(page, 0);

      await page.click('#btnToggleVarInspector');
      await expect(page.locator('#varInspectorDrawer')).toHaveClass(/open/);
      await expect(page.locator('#varInspectorEmpty')).toBeVisible();

      await page.click('#btnRefreshVars');
      await expect(page.locator('#varInspectorBody .var-item-name')).toHaveText(['alpha', 'beta'], { timeout: 30000 });
      await expect(page.locator('#varInspectorBody .var-item-type')).toHaveText(['int', 'str']);
      await expect(page.locator('#varInspectorBody .var-item-preview')).toHaveText(['1', "'two'"]);
      await expect(page.locator('#varInspectorEmpty')).toBeHidden();

      for (const theme of ['dark', 'light']) {
        await ensureTheme(page, theme);
        const color = await page.locator('#varInspectorBody .var-item-preview').first()
          .evaluate((el) => getComputedStyle(el).color);
        const bg = await page.locator('#varInspectorDrawer')
          .evaluate((el) => getComputedStyle(el).backgroundColor);
        expect(color).not.toBe(bg);
        await expect(page.locator('#varInspectorBody .var-item-name')).toHaveText(['alpha', 'beta']);
      }

      // QA-P5B-01: overlapping refreshes are newest-wins. Observe every render
      // so the discarded slow snapshot cannot slip through unnoticed.
      await page.evaluate(() => {
        window.__varRenders = [];
        const body = document.getElementById('varInspectorBody');
        const obs = new MutationObserver(() => {
          const names = Array.from(body.querySelectorAll('.var-item-name'))
            .map((el) => el.textContent);
          window.__varRenders.push(names.join(','));
        });
        obs.observe(body, { childList: true, subtree: true, characterData: true });
        window.__varObserver = obs;
      });
      await page.click('#btnRefreshVars');
      await page.click('#btnRefreshVars');
      await expect(page.locator('#varInspectorBody .var-item-name')).toHaveText(['fast'], { timeout: 30000 });
      const renders = await page.evaluate(() => {
        window.__varObserver.disconnect();
        return window.__varRenders.slice();
      });
      expect(renders.some((r) => r.indexOf('fast') !== -1)).toBe(true);
      expect(renders.some((r) => r.indexOf('slow') !== -1)).toBe(false);

      // Close restores focus to the toggle.
      await page.click('#btnCloseVarInspector');
      await expect(page.locator('#varInspectorDrawer')).not.toHaveClass(/open/);
      await expect(page.locator('#btnToggleVarInspector')).toBeFocused();

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-11: package installer empty / in-progress / success / failure.
    // ---------------------------------------------------------------
    test('S6-11: package installer is honest in empty, pending and failure states', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installInstallerDouble(page);
      await openWorkspace(page, appUrl, workspace([cell('py', 'python', 'return 1')]));
      const input = page.locator('#pkgInstallInput');
      const button = page.locator('#btnInstallPkg');

      // Empty input: explicit request, no runtime call.
      await button.click();
      await expect(page.locator('#toastMessage')).toHaveText('Enter a package name first');
      expect(await page.evaluate(() => window.__install.calls.length)).toBe(0);

      // Pending runtime load: no success may be shown before loadPyodide
      // resolves (an early success mutant would otherwise be overwritten by
      // the engine-ready toast).
      await page.evaluate(() => { window.__install.loadMode = 'hold'; });
      await input.fill('loadpkg');
      await button.click();
      await expect(button).toBeDisabled();
      await expect(button).toHaveText(/Installing/);
      await expect(page.locator('#toastMessage')).not.toContainText('Package installed: loadpkg');
      expect(await page.evaluate(() => window.__install.calls.length)).toBe(0);
      await page.evaluate(() => window.__install.releaseLoad());
      await expect(page.locator('#toastMessage')).toHaveText('Package installed: loadpkg', { timeout: 30000 });
      await expect(button).toBeEnabled();

      // Pending install: disabled + Installing, then success only after resolve.
      await page.evaluate(() => { window.__install.loadMode = 'ok'; window.__install.mode = 'hold'; });
      await input.fill('goodpkg');
      await button.click();
      await expect(button).toBeDisabled();
      await expect(button).toHaveText(/Installing/);
      expect((await page.evaluate(() => window.__install.calls)).slice(-1)[0]).toBe('goodpkg');
      // No success may be shown before the install promise resolves.
      await expect(page.locator('#toastMessage')).not.toContainText('Package installed: goodpkg');
      await page.evaluate(() => window.__install.finish());
      await expect(page.locator('#toastMessage')).toHaveText('Package installed: goodpkg', { timeout: 30000 });
      await expect(button).toBeEnabled();
      await expect(button).toHaveText(/Install/);

      // Failure: explicit failure toast, exactly one new logged error, no success.
      const errorsBefore = await h.errorCount(page);
      await page.evaluate(() => { window.__install.mode = 'reject'; });
      await input.fill('badpkg');
      await button.click();
      await expect(page.locator('#toastMessage')).toHaveText('Package install failed: badpkg', { timeout: 30000 });
      await expect(button).toBeEnabled();
      expect(await h.errorCount(page)).toBe(errorsBefore + 1);
      expect(await page.locator('#toastMessage').textContent()).not.toContain('installed');

      // The input stays keyboard reachable and Enter uses the same path.
      await input.focus();
      await expect(input).toBeFocused();
      await page.evaluate(() => { window.__install.mode = 'ok'; });
      await input.fill('enterpkg');
      await page.keyboard.press('Enter');
      await expect.poll(async () => page.evaluate(() => window.__install.calls.slice(-1)[0]))
        .toBe('enterpkg');
      await expect(page.locator('#toastMessage')).toHaveText('Package installed: enterpkg');

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-12: HTML preview sizing grows, clamps and ignores wrong messages.
    // ---------------------------------------------------------------
    test('S6-12: HTML preview sizing grows with content and rejects bad messages', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const html = [
        '<div id="tall" style="height:900px;background:linear-gradient(#fff,#cde);">tall</div>',
      ].join('');
      const css = '#tall-css { height: 640px; background: rgb(1, 2, 3); }';
      await openWorkspace(page, appUrl, workspace([
        cell('html', 'html', html),
        cell('css', 'css', css),
      ]));

      await h.runCell(page, 0);
      const frame = page.locator('iframe.html-preview-frame');
      await expect(frame).toBeVisible({ timeout: 30000 });
      await expect.poll(async () => frame.evaluate((el) => parseFloat(el.style.height) || el.offsetHeight),
        { timeout: 30000 }).toBeGreaterThan(500);
      const grownHeight = await frame.evaluate((el) => parseFloat(el.style.height) || el.offsetHeight);
      expect(grownHeight).toBeLessThanOrEqual(20000);

      // A top-window message (wrong source) must not resize the preview.
      await page.evaluate(() => {
        window.postMessage({ type: 'notebook-html-resize', height: 450 }, '*');
      });
      await page.evaluate(() => new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }));
      const afterWrongSource = await frame.evaluate((el) => parseFloat(el.style.height) || el.offsetHeight);
      expect(afterWrongSource).toBe(grownHeight);

      // The 25000 px message from the real frame is clamped away (ignored).
      await frame.evaluate(() => {
        parent.postMessage({ type: 'notebook-html-resize', height: 25000 }, '*');
      });
      await page.evaluate(() => new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }));
      const afterOversize = await frame.evaluate((el) => parseFloat(el.style.height) || el.offsetHeight);
      expect(afterOversize).toBe(grownHeight);
      expect(afterOversize).toBeLessThanOrEqual(20000);

      // Malformed shapes from the real frame source are ignored.
      await frame.evaluate(() => {
        parent.postMessage({ type: 'notebook-html-resize', height: '500' }, '*');
        parent.postMessage({ type: 'notebook-html-resize', height: NaN }, '*');
      });
      await page.evaluate(() => new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }));
      const finalHeight = await frame.evaluate((el) => parseFloat(el.style.height) || el.offsetHeight);
      expect(finalHeight).toBe(grownHeight);
      expect(finalHeight).toBeLessThanOrEqual(20000);

      // Boundary: 20,000 px content is accepted; 20,100 px is rejected (the
      // displayed height is left unchanged). Drive the real ResizeObserver
      // inside the child document.
      const frameHandle = await frame.elementHandle();
      const child = await frameHandle.contentFrame();
      await child.evaluate(() => {
        document.getElementById('__nb_content__').style.height = '20000px';
      });
      await expect.poll(async () => frame.evaluate((el) => parseFloat(el.style.height) || el.offsetHeight),
        { timeout: 5000 }).toBeGreaterThan(19000);
      await child.evaluate(() => {
        document.getElementById('__nb_content__').style.height = '20100px';
      });
      await page.evaluate(() => new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }));
      const afterBoundary = await frame.evaluate((el) => parseFloat(el.style.height) || el.offsetHeight);
      expect(afterBoundary).toBeGreaterThan(19000);
      expect(afterBoundary).toBeLessThanOrEqual(20000);

      // The companion CSS preview is fixed-height, scriptless and host-safe.
      await h.runCell(page, 1);
      const cssFrame = page.locator('iframe.css-preview-frame');
      await expect(cssFrame).toBeVisible({ timeout: 30000 });
      const cssHeight = await cssFrame.evaluate((el) => parseFloat(el.style.height) || el.offsetHeight);
      expect(cssHeight).toBe(180);
      expect(await cssFrame.getAttribute('srcdoc')).not.toContain('<script');

      // Host scroll metrics remain usable with the tall embedded content.
      const host = await page.evaluate(() => {
        const ws = document.querySelector('.workspace');
        return {
          pageOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
          workspaceScrollable: ws.scrollHeight >= ws.clientHeight,
        };
      });
      expect(host.pageOverflow).toBeLessThanOrEqual(1);
      expect(host.workspaceScrollable).toBe(true);
      await expect(page.locator('#btnSaveNotebook')).toBeVisible();
      await expect(page.locator('#btnRunAll')).toBeVisible();

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-13: hostile CSS/HTML cannot contaminate the host under themes/widths.
    // ---------------------------------------------------------------
    test('S6-13: sandboxed previews cannot alter host controls or exports', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const css = 'body { background: rgb(255, 0, 0) !important; } .btn { display: none !important; }';
      const html = [
        '<style>body { background: rgb(255, 0, 0) !important; }</style>',
        '<div id="hostile-marker">inside only</div>',
        '<script>',
        'try { parent.document.body.style.background = "rgb(255,0,0)"; } catch (e) {}',
        'try { parent.document.getElementById("btnSaveNotebook").style.display = "none"; } catch (e) {}',
        '<\/script>',
      ].join('');
      await openWorkspace(page, appUrl, workspace([
        cell('css', 'css', css),
        cell('html', 'html', html),
      ]));

      const hostBgBefore = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      await h.runCell(page, 0);
      await h.runCell(page, 1);
      await expect(page.locator('iframe.html-preview-frame')).toBeVisible({ timeout: 30000 });

      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(hostBgBefore);
      expect(await page.locator('#btnSaveNotebook').isVisible()).toBe(true);
      expect(await page.locator('#hostile-marker').count()).toBe(0);
      const sandbox = await page.locator('iframe.html-preview-frame').getAttribute('sandbox');
      expect(sandbox).not.toContain('allow-same-origin');

      // The CSS preview is a real sandboxed iframe; the hostile style applies
      // only inside it and its document is scriptless.
      const cssFrameEl = page.locator('iframe.css-preview-frame');
      await expect(cssFrameEl).toBeVisible();
      expect(await cssFrameEl.getAttribute('srcdoc')).not.toContain('<script');
      const cssSandbox = await cssFrameEl.getAttribute('sandbox');
      expect(cssSandbox).not.toBeNull();
      expect(cssSandbox).not.toContain('allow-');
      const cssHandle = await cssFrameEl.elementHandle();
      const cssDoc = await cssHandle.contentFrame();
      expect(await cssDoc.evaluate(() => getComputedStyle(document.body).backgroundColor))
        .toBe('rgb(255, 0, 0)');
      expect(await cssDoc.evaluate(() => document.querySelectorAll('script').length)).toBe(0);

      // Theme and width changes leave the host usable and the frame sandboxed.
      for (const theme of ['light', 'dark']) {
        await ensureTheme(page, theme);
        await expect(page.locator('#btnSaveNotebook')).toBeVisible();
        await expect(page.locator('iframe.html-preview-frame')).toHaveAttribute('sandbox', sandbox);
      }
      await page.click('#btnToggleWidth');
      await expect(page.locator('#btnSaveNotebook')).toBeVisible();
      await page.setViewportSize({ width: 360, height: 640 });
      const overflow = await page.evaluate(() =>
        Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);
      await page.setViewportSize({ width: 768, height: 1024 });
      const overflow768 = await page.evaluate(() =>
        Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
      expect(overflow768).toBeLessThanOrEqual(1);
      await expect(page.locator('#btnSaveNotebook')).toBeVisible();

      // The static HTML export stays script-free; the HTML cell is escaped as
      // source and the rendered preview is omitted, so no live marker exists.
      await page.click('#btnExportMenu');
      const download = await h.captureDownload(page, () => page.click('#exportHtml'));
      expect(download.bytes).not.toContain('<script');
      expect(download.bytes).not.toContain('id="hostile-marker"');
      expect(download.bytes).toContain('HTML preview omitted from static export');

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-14: long stdout and a large plot stay inside the output region.
    // ---------------------------------------------------------------
    test('S6-14: long output and a large plot scroll without breaking the page', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installLargePlotDouble(page);
      const longJs = [
        'for (let i = 0; i < 300; i++) {',
        "  console.log('long-line-' + i);",
        '}',
        'return 300;',
      ].join('\n');
      await openWorkspace(page, appUrl, workspace([
        cell('long', 'javascript', longJs),
        cell('plot', 'python', 'plt.plot([1, 2, 3])'),
      ]));

      await h.runCell(page, 0);
      await waitForRunEnd(page, 0);
      const metrics = await page.locator('.notebook-cell').nth(0).locator('.cell-output')
        .evaluate((el) => ({
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
          overflowY: getComputedStyle(el).overflowY,
        }));
      expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);
      expect(['auto', 'scroll']).toContain(metrics.overflowY);
      const scrolled = await page.locator('.notebook-cell').nth(0).locator('.cell-output')
        .evaluate((el) => { el.scrollTop = 120; return el.scrollTop; });
      expect(scrolled).toBeGreaterThan(0);
      await expect(page.locator('#btnRunAll')).toBeVisible();

      await h.runCell(page, 1);
      const img = page.locator('.notebook-cell').nth(1).locator('.output-plot img');
      await expect(img).toBeVisible({ timeout: 30000 });
      await expect.poll(async () => img.evaluate((el) => el.naturalWidth), { timeout: 30000 })
        .toBe(1600);
      const plot = await img.evaluate((el) => {
        const output = el.closest('.cell-output');
        return {
          renderedWidth: el.getBoundingClientRect().width,
          outputWidth: output.clientWidth,
          outputScrollWidth: output.scrollWidth,
        };
      });
      expect(plot.renderedWidth).toBeLessThanOrEqual(plot.outputWidth + 1);
      expect(plot.outputScrollWidth).toBeLessThanOrEqual(plot.outputWidth + 1);
      const overflow = await page.evaluate(() =>
        Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(1);

      // Narrow width keeps the long output scrollable and the plot bounded.
      await page.setViewportSize({ width: 360, height: 640 });
      const narrow = await page.evaluate(() => {
        const out = document.querySelectorAll('.cell-output')[0];
        const plot = document.querySelector('.output-plot img');
        return {
          pageOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth,
          longScroll: out.scrollHeight > out.clientHeight,
          plotWidth: plot.getBoundingClientRect().width,
          plotHost: plot.closest('.cell-output').clientWidth,
        };
      });
      expect(narrow.pageOverflow).toBeLessThanOrEqual(1);
      expect(narrow.longScroll).toBe(true);
      expect(narrow.plotWidth).toBeLessThanOrEqual(narrow.plotHost + 1);

      // The export carries the validated plot image and no active content.
      await page.click('#btnExportMenu');
      const download = await h.captureDownload(page, () => page.click('#exportHtml'));
      expect(download.bytes).toContain('data:image/png;base64,');
      expect(download.bytes).toContain(LARGE_PLOT_B64.slice(0, 64));
      expect(download.bytes).not.toContain('<script');

      mon.expectNone();
    });
  });
}
