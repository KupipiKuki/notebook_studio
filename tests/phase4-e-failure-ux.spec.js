// Phase 4 P4-E failure-UX matrix (docs/remediation/Notebook_Studio_Phase4_Handoff.md §9).
// Rows S5-23..S5-27 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts). NB_APP_PATH runs the whole spec against the byte-exact P4-D
// app for the negative control.
//
// All doubles are labeled test-side API boundaries (download anchor/URL spies,
// clipboard, file pickers). No app test hooks; no .skip/.only; no fixed sleeps.

import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

// --- Fixtures ----------------------------------------------------------------

function cell(id, language, content) {
  return {
    id: id,
    type: language === 'markdown' ? 'markdown' : 'code',
    language: language,
    content: content,
    executionCount: null,
  };
}

function workspace(cells, id = 'nbP4E', name = 'phase4e.nb', extra = {}) {
  return { activeId: id, notebooks: [{ id: id, name: name, cells: cells }], ...extra };
}

// --- Page helpers ------------------------------------------------------------

async function openWorkspace(page, appUrl, ws) {
  await h.seedStorage(page, { np_notebook_state: JSON.stringify(ws) });
  await page.goto(appUrl, { timeout: 60000 });
  await h.waitForApp(page);
}

async function exportVia(page, id) {
  await page.click('#btnExportMenu');
  await page.click('#' + id);
}

async function clickCellAction(page, index, action) {
  await page.locator('.notebook-cell').nth(index)
    .locator('.cell-action-btn[data-action="' + action + '"]').click();
}

async function runPaletteCommand(page, label) {
  await page.click('#btnCommandPalette');
  await page.fill('#cmdPaletteInput', label);
  await page.locator('#cmdPaletteList .cmd-item', { hasText: label }).click();
}

async function downloadSpy(page) {
  return page.evaluate(() => window.__dl || null);
}

async function pickerSpy(page) {
  return page.evaluate(() => window.__picker || null);
}

// Labeled API-boundary double: intercept the download anchor and object URL so
// success, failure and click-before-revoke order are deterministic.
const DOWNLOAD_SPY = `
  window.__dl = { created: 0, clicked: 0, revoked: 0, order: [], failCreate: false };
  const realCreate = URL.createObjectURL.bind(URL);
  URL.createObjectURL = function(blob) {
    window.__dl.created++;
    window.__dl.order.push('create');
    if (window.__dl.failCreate) throw new Error('forced-object-url');
    return realCreate(blob);
  };
  const realRevoke = URL.revokeObjectURL.bind(URL);
  URL.revokeObjectURL = function(url) {
    window.__dl.revoked++;
    window.__dl.order.push('revoke');
    return realRevoke(url);
  };
  const realClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function() {
    window.__dl.clicked++;
    window.__dl.order.push('click');
    return realClick.apply(this, arguments);
  };
`;

async function installDownloadSpy(page, failCreate) {
  await page.addInitScript(DOWNLOAD_SPY);
  await page.addInitScript((fail) => { window.__dl.failCreate = fail; }, !!failCreate);
}

// Labeled API-boundary double: clipboard success / rejection / absent.
const CLIPBOARD_SPY = `
  (function() {
    const mode = MODE;
    const fake = mode === 'missing' ? undefined : {
      writeText: function(text) {
        window.__copied = text;
        if (mode === 'deferred') {
          return new Promise(function(resolve, reject) {
            window.__clipboardResolve = resolve;
            window.__clipboardReject = reject;
          });
        }
        return mode === 'denied'
          ? Promise.reject(new Error('denied'))
          : Promise.resolve();
      }
    };
    try {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: fake });
    } catch (e) {
      try {
        Object.defineProperty(Navigator.prototype, 'clipboard', {
          configurable: true,
          get: function() { return fake; }
        });
      } catch (e2) {}
    }
  })();
`;

async function installClipboard(page, mode) {
  await page.addInitScript(CLIPBOARD_SPY.replace('MODE', JSON.stringify(mode)));
}

// Labeled API-boundary double for the File System Access pickers and the hidden
// file-input fallback (the real chooser is never opened).
const PICKER_SPY = `
  (function() {
    const opts = OPTS;
    window.__picker = { open: 0, save: 0, fileInputClicks: 0 };
    if (opts.open === 'cancel') {
      window.showOpenFilePicker = function() {
        return Promise.reject(Object.assign(new Error('cancel'), { name: 'AbortError' }));
      };
    } else if (opts.open === 'error') {
      window.showOpenFilePicker = function() {
        return Promise.reject(Object.assign(new Error('picker-failed'), { name: 'NotAllowedError' }));
      };
    }
    if (opts.save === 'cancel') {
      window.showSaveFilePicker = function() {
        return Promise.reject(Object.assign(new Error('cancel'), { name: 'AbortError' }));
      };
    } else if (opts.save === 'denied') {
      window.showSaveFilePicker = function() {
        return Promise.reject(Object.assign(new Error('picker-denied'), { name: 'NotAllowedError' }));
      };
    } else if (opts.save === 'writefail') {
      window.showSaveFilePicker = async function() {
        return {
          name: 'probe.nb',
          createWritable: async function() {
            return {
              write: async function() {
                throw Object.assign(new Error('disk-full'), { name: 'NotAllowedError' });
              },
              close: async function() {}
            };
          }
        };
      };
    }
    const realInputClick = HTMLInputElement.prototype.click;
    HTMLInputElement.prototype.click = function() {
      if (this.id === 'fileInput') {
        window.__picker.fileInputClicks++;
        return;
      }
      return realInputClick.apply(this, arguments);
    };
  })();
`;

async function installPickers(page, opts) {
  await page.addInitScript(PICKER_SPY.replace('OPTS', JSON.stringify(opts)));
}

for (const origin of ORIGINS) {
  test.describe(`phase4e-failure-ux @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S5-23: every export reports a forced download failure; success
    // revokes the object URL only after the click attempt.
    // ---------------------------------------------------------------
    test('S5-23 N17: forced download failure on every export', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installDownloadSpy(page, true);
      await openWorkspace(page, appUrl, h.soloWorkspace());
      const errorsBefore = await h.errorCount(page);

      const exports = [
        { id: 'exportJson', success: 'Exported JSON' },
        { id: 'exportMarkdown', success: 'Exported Markdown' },
        { id: 'exportIpynb', success: 'Exported Jupyter Notebook (.ipynb)' },
        { id: 'exportHtml', success: 'Exported standalone HTML' },
      ];
      for (const item of exports) {
        await exportVia(page, item.id);
        await expect.poll(() => h.readToast(page), { timeout: 15000 })
          .toBe('Export failed: forced-object-url');
        expect(await h.readToast(page)).not.toContain(item.success);
      }
      const spy = await downloadSpy(page);
      expect(spy.clicked).toBe(0);
      expect(await h.errorCount(page)).toBe(errorsBefore + exports.length);
      mon.expectNone();
    });

    test('S5-23b N17: object URL is revoked after the click attempt', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installDownloadSpy(page, false);
      await openWorkspace(page, appUrl, h.soloWorkspace());
      await exportVia(page, 'exportJson');
      await expect.poll(async () => (await downloadSpy(page)).revoked, { timeout: 15000 })
        .toBe(1);
      const spy = await downloadSpy(page);
      expect(spy.created).toBe(1);
      expect(spy.clicked).toBe(1);
      expect(spy.revoked).toBe(1);
      const clickAt = spy.order.indexOf('click');
      const revokeAt = spy.order.indexOf('revoke');
      expect(clickAt).toBeGreaterThanOrEqual(0);
      expect(revokeAt).toBeGreaterThan(clickAt);
      expect(await h.readToast(page)).toBe('Exported JSON');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-23c/S5-27: an exported HTML file reopens script-free, with
    // hostile source kept as text and no iframe.
    // ---------------------------------------------------------------
    test('S5-23c N17: exported HTML reopens script-free', async ({ page, context }) => {
      const mon = h.trackErrors(page, origin);
      await h.installNoPicker(page);
      const hostile = '</pre><script>window.__pwned=1</script>' +
        '<img src=x onerror="window.__pwned=2">';
      await openWorkspace(page, appUrl, workspace([
        cell('m', 'markdown', '# Reopen'),
        cell('h', 'javascript', hostile),
        cell('p', 'html', '<b>preview</b>'),
      ]));
      await h.runCell(page, 2);
      await expect.poll(() => page.locator('.notebook-cell').nth(2)
        .locator('.cell-prompt').textContent(), { timeout: 60000 }).not.toBe('[*]');

      const dl = await h.captureDownload(page, async () => {
        await exportVia(page, 'exportHtml');
      });
      const file = path.join(os.tmpdir(),
        'nb-p4e-export-' + origin + '-' + Date.now() + '.html');
      fs.writeFileSync(file, dl.bytes, 'utf8');
      try {
        const reopen = await context.newPage();
        const monReopen = h.trackErrors(reopen, 'file');
        await reopen.goto(pathToFileURL(file).href, { timeout: 30000 });
        expect(await reopen.title()).toBe('phase4e.nb');
        expect(await reopen.evaluate(() => document.scripts.length)).toBe(0);
        expect(await reopen.evaluate(() => window.__pwned)).toBeUndefined();
        expect(await reopen.locator('iframe, script').count()).toBe(0);
        const body = await reopen.locator('body').textContent();
        expect(body).toContain('</pre><script>window.__pwned=1</script>');
        expect(body).toContain('<img src=x onerror="window.__pwned=2">');
        expect(body).toContain('HTML preview omitted from static export.');
        monReopen.expectNone();
      } finally {
        try { fs.unlinkSync(file); } catch (e) {}
      }
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-24: clipboard success / denied / unavailable, per-cell and log.
    // ---------------------------------------------------------------
    test('S5-24a N17: denied clipboard reports failure without unhandled rejection', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installClipboard(page, 'denied');
      await openWorkspace(page, appUrl, workspace([cell('c', 'javascript', 'copy-me')]));
      await clickCellAction(page, 0, 'copy');
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toBe('Copy failed: denied');
      expect(await page.evaluate(() => window.__copied)).toBe('copy-me');
      mon.expectNone();
    });

    test('S5-24b N17: missing clipboard API is reported as unavailable', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installClipboard(page, 'missing');
      await openWorkspace(page, appUrl, workspace([cell('c', 'javascript', 'copy-me')]));
      const errorsBefore = await h.errorCount(page);
      await clickCellAction(page, 0, 'copy');
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toBe('Clipboard is unavailable in this browser');
      expect(await h.errorCount(page)).toBe(errorsBefore + 1);
      mon.expectNone();
    });

    test('S5-24c N17: clipboard success passes exact text only after resolve', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installClipboard(page, 'deferred');
      await openWorkspace(page, appUrl, workspace([cell('c', 'javascript', 'copy-me')]));
      const toastBefore = await h.readToast(page);

      await clickCellAction(page, 0, 'copy');
      await expect.poll(async () => page.evaluate(() => window.__copied), { timeout: 15000 })
        .toBe('copy-me');
      // QA-P4E-01: success must not be claimed before the write resolves.
      expect(await h.readToast(page)).toBe(toastBefore);
      await page.evaluate(() => window.__clipboardResolve());
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toBe('Cell code copied to clipboard');

      // Error-log copy: one import failure creates one row; same deferred rule.
      await page.setInputFiles('#fileInput', {
        name: 'bad.json',
        mimeType: 'application/json',
        buffer: Buffer.from('not json {'),
      });
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toContain('Error opening file');
      await page.click('#statusErrorIndicator');
      await page.locator('#errorLogList button[data-error-action="copy"]').first().click();
      await expect.poll(async () => page.evaluate(() => window.__copied), { timeout: 15000 })
        .toContain('Failed to open "bad.json"');
      expect(await h.readToast(page)).not.toBe('Error copied to clipboard');
      await page.evaluate(() => window.__clipboardResolve());
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toBe('Error copied to clipboard');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-25: picker cancel is silent; picker errors fall back honestly.
    // ---------------------------------------------------------------
    test('S5-25 N17: picker cancel and fallback states', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installPickers(page, { open: 'cancel', save: 'cancel' });
      await installDownloadSpy(page, false);
      await openWorkspace(page, appUrl, h.soloWorkspace());
      const tabsBefore = await h.tabCount(page);
      const toastBefore = await h.readToast(page);
      const errorsBefore = await h.errorCount(page);

      // Open cancel: silent, no chooser fallback, no state change.
      await page.click('#btnOpenNotebook');
      expect(await pickerSpy(page)).toEqual({ open: 0, save: 0, fileInputClicks: 0 });
      expect(await downloadSpy(page)).toMatchObject({ clicked: 0 });
      expect(await h.tabCount(page)).toBe(tabsBefore);
      expect(await h.readToast(page)).toBe(toastBefore);
      expect(await h.errorCount(page)).toBe(errorsBefore);

      // Save-As cancel: silent, no download, no toast change.
      await runPaletteCommand(page, 'Save Notebook As');
      expect((await downloadSpy(page)).clicked).toBe(0);
      expect(await h.readToast(page)).toBe(toastBefore);
      expect(await h.errorCount(page)).toBe(errorsBefore);
      mon.expectNone();
    });

    test('S5-25b N17: picker error and file-read error are honest', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installPickers(page, { open: 'error', save: 'denied' });
      await installDownloadSpy(page, false);
      await openWorkspace(page, appUrl, h.soloWorkspace());
      const tabsBefore = await h.tabCount(page);
      const errorsBefore = await h.errorCount(page);

      // Open non-cancel error: fall back to the hidden file input.
      await page.click('#btnOpenNotebook');
      await expect.poll(async () => (await pickerSpy(page)).fileInputClicks, { timeout: 15000 })
        .toBe(1);
      expect(await h.errorCount(page)).toBe(errorsBefore + 1);
      expect(await h.tabCount(page)).toBe(tabsBefore);

      // Save-As non-cancel error: fallback download with an honest result.
      await runPaletteCommand(page, 'Save Notebook As');
      await expect.poll(async () => (await downloadSpy(page)).clicked, { timeout: 15000 })
        .toBe(1);
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toBe('Notebook saved and downloaded');

      // A file-read/parse error is explicit and mutates nothing.
      const cellsBefore = await h.cellCount(page);
      const errorsParse = await h.errorCount(page);
      await page.setInputFiles('#fileInput', {
        name: 'broken.nb',
        mimeType: 'application/json',
        buffer: Buffer.from('not json {'),
      });
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toContain('Error opening file');
      expect(await h.errorCount(page)).toBe(errorsParse + 1);
      expect(await h.cellCount(page)).toBe(cellsBefore);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-26: a native write failure falls back; a double failure keeps
    // the unsaved flag and reports Save failed.
    // ---------------------------------------------------------------
    test('S5-26 N17: native-save failure falls back or reports Save failed', async ({ page, browser }) => {
      const mon = h.trackErrors(page, origin);
      await installPickers(page, { open: 'cancel', save: 'writefail' });
      await installDownloadSpy(page, false);
      await openWorkspace(page, appUrl, workspace(
        [cell('c', 'javascript', 'keep me')], 'nbS', 'solo.nb',
        { unsavedNotebookIds: ['nbS'] }));
      await runPaletteCommand(page, 'Save Notebook As');
      await expect.poll(async () => (await downloadSpy(page)).clicked, { timeout: 15000 })
        .toBe(1);
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toBe('Notebook saved and downloaded');
      mon.expectNone();

      // Second context: the write fails and the fallback download also fails.
      const ctx = await browser.newContext();
      try {
        const page2 = await ctx.newPage();
        const mon2 = h.trackErrors(page2, origin);
        await installPickers(page2, { open: 'cancel', save: 'writefail' });
        await installDownloadSpy(page2, true);
        await openWorkspace(page2, appUrl, workspace(
          [cell('c', 'javascript', 'keep me')], 'nbS', 'solo.nb',
          { unsavedNotebookIds: ['nbS'] }));
        await runPaletteCommand(page2, 'Save Notebook As');
        await expect.poll(() => h.readToast(page2), { timeout: 15000 })
          .toBe('Save failed: forced-object-url');
        await expect.poll(async () => {
          const raw = await h.readStorage(page2, 'np_notebook_state');
          if (!raw) return false;
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed.unsavedNotebookIds) &&
            parsed.unsavedNotebookIds.indexOf('nbS') !== -1;
        }, { timeout: 15000 }).toBe(true);

        // QA-P4E-02: the in-memory flag must still be set too. A subsequent
        // save attempt persists whatever the app currently believes; a mutant
        // that clears only the in-memory set loses the flag here.
        await page2.click('#btnSaveNotebook');
        await expect.poll(() => h.readToast(page2), { timeout: 15000 })
          .toBe('Save failed: forced-object-url');
        await expect.poll(async () => {
          const raw = await h.readStorage(page2, 'np_notebook_state');
          if (!raw) return false;
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed.unsavedNotebookIds) &&
            parsed.unsavedNotebookIds.indexOf('nbS') !== -1;
        }, { timeout: 15000 }).toBe(true);
        mon2.expectNone();
      } finally {
        await ctx.close();
      }
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-27: incompatible formats each give one explicit error and one
    // error-log entry without partial import.
    // ---------------------------------------------------------------
    test('S5-27 N17: incompatible formats are rejected atomically', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, h.soloWorkspace());
      const tabsBefore = await h.tabCount(page);
      const cellsBefore = await h.cellCount(page);
      const cases = [
        {
          name: 'nb3.ipynb',
          fragment: 'Unsupported Jupyter nbformat',
          text: JSON.stringify({ nbformat: 3, nbformat_minor: 0, metadata: {}, cells: [] }),
        },
        {
          name: 'v2.nb',
          fragment: 'Unsupported notebook formatVersion: 2',
          text: JSON.stringify({ format: 'notebook-studio', formatVersion: 2, id: 'x', name: 'x.nb', cells: [] }),
        },
        {
          name: 'other.nb',
          fragment: 'Unsupported notebook format: other',
          text: JSON.stringify({ format: 'other', formatVersion: 1, id: 'x', name: 'x.nb', cells: [] }),
        },
        { name: 'nul.nb', fragment: 'binary', text: 'bad\u0000binary' },
        { name: 'huge.nb', fragment: 'import limit', text: 'x'.repeat(5 * 1024 * 1024 + 10) },
        {
          name: 'nosrc.ipynb',
          fragment: 'no readable source',
          text: JSON.stringify({
            nbformat: 4, nbformat_minor: 4, metadata: {},
            cells: [{ cell_type: 'code', metadata: {}, execution_count: null, outputs: [] }],
          }),
        },
      ];
      for (const item of cases) {
        const errorsBefore = await h.errorCount(page);
        await page.setInputFiles('#fileInput', {
          name: item.name,
          mimeType: 'application/json',
          buffer: Buffer.from(item.text, 'utf8'),
        });
        await expect.poll(() => h.readToast(page), { timeout: 15000 })
          .toContain(item.fragment);
        expect(await h.errorCount(page)).toBe(errorsBefore + 1);
        expect(await h.tabCount(page)).toBe(tabsBefore);
        expect(await h.cellCount(page)).toBe(cellsBefore);
      }
      mon.expectNone();
    });
  });
}
