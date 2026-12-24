// Phase 1 import validation / atomicity regression matrix (N08).
// Matrix IDs refer to docs/Notebook_Studio_Phase1_Coder_Handoff.md §7.

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

function nbFile(name, text) {
  return { name, mimeType: 'application/json', buffer: Buffer.from(text, 'utf8') };
}

async function settle(page) {
  await page.waitForTimeout(200);
}

for (const origin of ORIGINS) {
  test.describe(`phase1-import @${origin}`, () => {
    let appUrl;

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    test('N1-19 valid .nb single notebook imports normalized and becomes active', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl);
      await h.waitForApp(page);
      const doc = {
        cells: [
          { id: 'x1', type: 'code', language: 'javascript', content: 'IMPORT-JS-CONTENT', executionCount: null },
          { id: 'x2', type: 'markdown', language: 'markdown', content: '# IMPORT-MD', executionCount: null },
        ],
      };
      await page.setInputFiles('#fileInput', nbFile('imported.nb', JSON.stringify(doc)));
      await h.waitForApp(page);
      await settle(page);
      expect(await h.tabCount(page)).toBe(2);
      expect(await h.activeTabName(page)).toBe('imported.nb');
      expect(await h.getCellContent(page, 0)).toBe('IMPORT-JS-CONTENT');
      expect(await h.cellLanguage(page, 0)).toBe('javascript');
      expect(await h.getCellContent(page, 1)).toBe('# IMPORT-MD');
      expect(await h.cellLanguage(page, 1)).toBe('markdown');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks).toHaveLength(2);
      expect(stored.notebooks[1].name).toBe('imported.nb');
      mon.expectNone();
    });

    test('N1-20 .ipynb imports source string and source array with correct types', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl);
      await h.waitForApp(page);
      const doc = {
        cells: [
          { cell_type: 'markdown', metadata: {}, source: '# Jupy Title' },
          { cell_type: 'code', metadata: {}, source: ['line1\n', 'line2'], execution_count: 3, outputs: [] },
        ],
        metadata: { language_info: { name: 'python' } },
        nbformat: 4,
        nbformat_minor: 2,
      };
      await page.setInputFiles('#fileInput', nbFile('jupy-test.ipynb', JSON.stringify(doc)));
      await h.waitForApp(page);
      await settle(page);
      expect(await h.activeTabName(page)).toBe('jupy-test.nb');
      expect(await h.getCellContent(page, 0)).toBe('# Jupy Title');
      expect(await h.cellLanguage(page, 0)).toBe('markdown');
      expect(await h.getCellContent(page, 1)).toBe('line1\nline2');
      expect(await h.cellLanguage(page, 1)).toBe('python');
      const prompt = await page.locator('.notebook-cell').nth(1).locator('.cell-prompt').textContent();
      expect(prompt).toBe('[3]');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      const imported = stored.notebooks.find((n) => n.name === 'jupy-test.nb');
      expect(imported.cells[1].executionCount).toBe(3);
      mon.expectNone();
    });

    test('N1-21 malformed JSON / missing cells / non-array cells reject atomically', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl);
      await h.waitForApp(page);
      await settle(page);
      const tabsBefore = await h.tabCount(page);
      const activeBefore = await h.activeTabName(page);
      const contentBefore = await h.getCellContent(page, 0);
      const storageBefore = await h.readStorage(page, 'np_notebook_state');

      // Malformed JSON
      await page.setInputFiles('#fileInput', nbFile('broken.nb', '{ this is not json'));
      await settle(page);
      let toast = await h.readToast(page);
      expect(toast.toLowerCase()).toContain('error');

      // Missing cells
      await page.setInputFiles('#fileInput', nbFile('nocells.nb', JSON.stringify({ name: 'nocells.nb' })));
      await settle(page);
      toast = await h.readToast(page);
      expect(toast.toLowerCase()).toContain('error');

      // Non-array cells
      await page.setInputFiles('#fileInput', nbFile('badcells.nb', JSON.stringify({ cells: { 0: 'x' } })));
      await settle(page);
      toast = await h.readToast(page);
      expect(toast.toLowerCase()).toContain('error');

      expect(await h.tabCount(page)).toBe(tabsBefore);
      expect(await h.activeTabName(page)).toBe(activeBefore);
      expect(await h.getCellContent(page, 0)).toBe(contentBefore);
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(storageBefore);
      expect(await h.errorCount(page)).toBeGreaterThan(0);
      mon.expectNone();
    });

    test('N1-22 non-object cell / non-string content reject atomically with index', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl);
      await h.waitForApp(page);
      await settle(page);
      const storageBefore = await h.readStorage(page, 'np_notebook_state');
      const tabsBefore = await h.tabCount(page);

      await page.setInputFiles('#fileInput', nbFile('nonobj.nb', JSON.stringify({ cells: [42, { id: 'a', content: 'ok' }] })));
      await settle(page);
      let toast = await h.readToast(page);
      expect(toast).toContain('cell 0');
      expect(toast.toLowerCase()).toContain('error');

      await page.setInputFiles('#fileInput', nbFile('badcontent.nb', JSON.stringify({ cells: [{ id: 'a', content: 5 }] })));
      await settle(page);
      toast = await h.readToast(page);
      expect(toast).toContain('cell 0');

      expect(await h.tabCount(page)).toBe(tabsBefore);
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(storageBefore);
      mon.expectNone();
    });

    test('N1-23 oversized and over-cell-count inputs are rejected before mutation', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl);
      await h.waitForApp(page);
      await settle(page);
      const storageBefore = await h.readStorage(page, 'np_notebook_state');
      const tabsBefore = await h.tabCount(page);

      // Size cap: > 5 MB input.
      const big = 'x'.repeat(5 * 1024 * 1024 + 100);
      await page.setInputFiles('#fileInput', nbFile('big.nb', big));
      await settle(page);
      let toast = await h.readToast(page);
      expect(toast).toContain('limit');

      // Cell-count cap: 5001 cells.
      const many = JSON.stringify({ cells: Array.from({ length: 5001 }, (_, i) => ({ id: 'c' + i, content: 'x', language: 'python', type: 'code' })) });
      await page.setInputFiles('#fileInput', nbFile('many.nb', many));
      await settle(page);
      toast = await h.readToast(page);
      expect(toast).toContain('cell');

      expect(await h.tabCount(page)).toBe(tabsBefore);
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(storageBefore);
      mon.expectNone();
    });

    test('N1-24 duplicate/missing ids and unknown language/type are normalized and run', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl);
      await h.waitForApp(page);
      const doc = {
        cells: [
          { id: 'dup', language: 'js', content: 'return 1+1;', type: 'code' },
          { id: 'dup', language: 'kotlin', content: 'unknown lang cell', type: 'weird' },
          { language: 'python', content: 'no id cell', type: 'code' },
          { type: 'markdown', content: '## typed md', language: '' },
        ],
      };
      await page.setInputFiles('#fileInput', nbFile('normalize.nb', JSON.stringify(doc)));
      await h.waitForApp(page);
      await settle(page);
      expect(await h.activeTabName(page)).toBe('normalize.nb');
      expect(await h.cellCount(page)).toBe(4);
      expect(await h.cellLanguage(page, 0)).toBe('javascript');
      expect(await h.cellLanguage(page, 1)).toBe('python'); // unknown language → documented default
      expect(await h.cellLanguage(page, 3)).toBe('markdown');
      // ids repaired to be unique
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      const imported = stored.notebooks.find((n) => n.name === 'normalize.nb');
      const ids = imported.cells.map((c) => c.id);
      expect(new Set(ids).size).toBe(4);
      expect(ids.every((id) => typeof id === 'string' && id.length > 0)).toBe(true);
      // transient fields are not persisted
      expect(imported.cells.every((c) => !('output' in c) && !('isEditingMd' in c) && !('lastExecutionTime' in c))).toBe(true);
      // the normalized JS cell runs without crash
      await h.runCell(page, 0);
      await page.waitForTimeout(400);
      const out = await page.locator('.notebook-cell').nth(0).locator('.cell-output').textContent();
      expect(out).toContain('2');
      mon.expectNone();
    });

    test('N1-25 UTF-8 BOM-prefixed .nb imports successfully', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl);
      await h.waitForApp(page);
      const doc = { cells: [{ id: 'b1', type: 'code', language: 'javascript', content: 'BOM-CONTENT' }] };
      await page.setInputFiles('#fileInput', nbFile('bom.nb', '\uFEFF' + JSON.stringify(doc)));
      await h.waitForApp(page);
      await settle(page);
      expect(await h.activeTabName(page)).toBe('bom.nb');
      expect(await h.getCellContent(page, 0)).toBe('BOM-CONTENT');
      mon.expectNone();
    });

    test('N1-26 state-shaped workspace JSON imports all valid notebooks as tabs', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl);
      await h.waitForApp(page);
      const doc = {
        activeId: 'wsB',
        notebooks: [
          { id: 'wsA', name: 'ws-a.nb', cells: [{ id: 'wa1', type: 'code', language: 'javascript', content: 'WS-A-CONTENT' }] },
          { id: 'wsB', name: 'ws-b.nb', cells: [{ id: 'wb1', type: 'markdown', language: 'markdown', content: '# WS-B-CONTENT' }] },
        ],
      };
      await page.setInputFiles('#fileInput', nbFile('workspace.json', JSON.stringify(doc)));
      await h.waitForApp(page);
      await settle(page);
      expect(await h.tabCount(page)).toBe(3);
      expect(await h.activeTabName(page)).toBe('ws-b.nb');
      const names = await h.tabNames(page);
      expect(names).toContain('ws-a.nb');
      expect(names).toContain('ws-b.nb');
      await h.switchToTab(page, 1);
      expect(await h.getCellContent(page, 0)).toBe('WS-A-CONTENT');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks.map((n) => n.name)).toEqual(expect.arrayContaining(['ws-a.nb', 'ws-b.nb']));
      mon.expectNone();
    });

    test('N1-26b state-shaped import with no valid notebooks rejects atomically', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl);
      await h.waitForApp(page);
      await settle(page);
      const storageBefore = await h.readStorage(page, 'np_notebook_state');
      const tabsBefore = await h.tabCount(page);
      await page.setInputFiles('#fileInput', nbFile('ws-bad.json', JSON.stringify({ activeId: 'x', notebooks: [42] })));
      await settle(page);
      const toast = await h.readToast(page);
      expect(toast.toLowerCase()).toContain('error');
      expect(await h.tabCount(page)).toBe(tabsBefore);
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(storageBefore);
      mon.expectNone();
    });

    test('N08 native-open path uses the shared parser and imports (labeled open-picker double)', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // API-boundary double (labeled): File System Access open picker.
      await h.installOpenDouble(page);
      await page.goto(appUrl);
      await h.waitForApp(page);
      await settle(page);
      const storageBefore = await h.readStorage(page, 'np_notebook_state');
      const tabsBefore = await h.tabCount(page);

      // Failure path: malformed file through the native picker must not mutate.
      await page.evaluate(() => { window.__nbTestOpen.contents = '{ not json'; window.__nbTestOpen.name = 'native-broken.nb'; });
      await page.click('#btnOpenNotebook');
      await settle(page);
      let toast = await h.readToast(page);
      expect(toast.toLowerCase()).toContain('error');
      expect(await h.tabCount(page)).toBe(tabsBefore);
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(storageBefore);

      // Success path.
      const doc = { cells: [{ id: 'n1', type: 'code', language: 'javascript', content: 'NATIVE-IMPORT-CONTENT' }] };
      await page.evaluate((d) => { window.__nbTestOpen.contents = JSON.stringify(d); window.__nbTestOpen.name = 'native-good.nb'; }, doc);
      await page.click('#btnOpenNotebook');
      await h.waitForApp(page);
      await settle(page);
      expect(await page.evaluate(() => window.__nbTestOpen.calls)).toBe(2);
      expect(await h.activeTabName(page)).toBe('native-good.nb');
      expect(await h.getCellContent(page, 0)).toBe('NATIVE-IMPORT-CONTENT');
      mon.expectNone();
    });

    test('FAIL-5 native open with a failing browser save keeps the honest failure toast', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // API-boundary doubles (labeled): File System Access open picker, and
      // localStorage quota denial for np_notebook_state. Seed first so the
      // seed write happens before the denial double is installed.
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await h.installQuotaDouble(page);
      await h.installOpenDouble(page);
      await page.goto(appUrl);
      await h.waitForApp(page);
      await settle(page);
      const storageBefore = await h.readStorage(page, 'np_notebook_state');
      const tabsBefore = await h.tabCount(page);
      const doc = { cells: [{ id: 'q1', type: 'code', language: 'javascript', content: 'NATIVE-QUOTA-CONTENT' }] };
      await page.evaluate((d) => { window.__nbTestOpen.contents = JSON.stringify(d); window.__nbTestOpen.name = 'native-quota.nb'; }, doc);
      await page.click('#btnOpenNotebook');
      await h.waitForApp(page);
      await settle(page);
      // The import itself succeeded (in memory) and became the active tab.
      expect(await h.activeTabName(page)).toBe('native-quota.nb');
      expect(await h.tabCount(page)).toBe(tabsBefore + 1);
      // The honest failure toast must not be overwritten by a plain success toast.
      const toast = await h.readToast(page);
      expect(toast).toContain('in memory');
      expect(toast).toContain('browser save failed');
      expect(toast.includes('Opened notebook: native-quota.nb')).toBe(false);
      // Storage untouched (quota denied).
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(storageBefore);
      mon.expectNone();
    });

    test('N08 import while the active notebook has unsaved edits keeps those edits', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'DIRTY-BEFORE-IMPORT');
      const doc = { cells: [{ id: 'i1', type: 'code', language: 'javascript', content: 'IMPORT-AFTER-DIRTY' }] };
      await page.setInputFiles('#fileInput', nbFile('after-dirty.nb', JSON.stringify(doc)));
      await h.waitForApp(page);
      await settle(page);
      // Active notebook switch: imported becomes active; original keeps its edit.
      expect(await h.activeTabName(page)).toBe('after-dirty.nb');
      await h.switchToTab(page, 0);
      expect(await h.getCellContent(page, 1)).toBe('DIRTY-BEFORE-IMPORT');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      const solo = stored.notebooks.find((n) => n.name === 'solo.nb');
      expect(solo.cells[1].content).toBe('DIRTY-BEFORE-IMPORT');
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // F3 (auditor §6.2): in recovery mode saveState() returns false BY
    // DESIGN — the import toast must say the storage was not written
    // (recovery mode), not claim a browser-save failure.
    // -------------------------------------------------------------------
    test('N1-39 recovery-mode import toasts storage not written (recovery mode), keeps recovery intact', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const corrupt = '{n139-corrupt-not-json';
      await h.seedStorage(page, { np_notebook_state: corrupt });
      // API-boundary double (labeled): File System Access open picker.
      await h.installOpenDouble(page);
      await page.goto(appUrl);
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toContain('Recovery mode');
      const doc = { cells: [{ id: 'r1', type: 'code', language: 'javascript', content: 'RECOVERY-MODE-IMPORT-CONTENT' }] };
      await page.evaluate((d) => { window.__nbTestOpen.contents = JSON.stringify(d); window.__nbTestOpen.name = 'recovery-open.nb'; }, doc);
      await page.click('#btnOpenNotebook');
      await h.waitForApp(page);
      await settle(page);
      // The honest recovery-mode wording — no false browser-save-failure claim.
      const toast = await h.readToast(page);
      expect(toast).toContain('recovery mode');
      expect(toast).toContain('storage not written');
      expect(toast.toLowerCase().includes('browser save failed')).toBe(false);
      // The corrupt raw and the preserved recovery envelope are intact.
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(corrupt);
      const envelope = JSON.parse(await h.readStorage(page, 'np_notebook_state_recovery'));
      expect(envelope.raw).toBe(corrupt);
      expect(envelope.reason).toBe('parse_error');
      // The imported notebook became active.
      expect(await h.activeTabName(page)).toBe('recovery-open.nb');
      expect(await h.getCellContent(page, 0)).toBe('RECOVERY-MODE-IMPORT-CONTENT');
      mon.expectNone();
    });
  });
}
