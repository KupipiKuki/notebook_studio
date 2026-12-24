// Phase 4 P4-A document format matrix (docs/remediation/Notebook_Studio_Phase4_Handoff.md §5).
// Rows S5-01..S5-06 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts, synthetic storage). NB_APP_PATH runs the whole spec against
// the byte-exact pre-P4 app for the required negative control.
//
// No app test hooks. No .skip/.only. No fixed sleeps; the slow cell is app code
// and interactions are poll-based.

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

// --- Synthetic fixtures ------------------------------------------------------

function cell(id, language, content, executionCount = null) {
  return {
    id: id,
    type: language === 'markdown' ? 'markdown' : 'code',
    language: language,
    content: content,
    executionCount: executionCount,
  };
}

function workspace(cells, id = 'nbP4A', name = 'phase4a.nb') {
  return { activeId: id, notebooks: [{ id: id, name: name, cells: cells }] };
}

function documentOf(ws) {
  return {
    format: 'notebook-studio',
    formatVersion: 1,
    id: ws.notebooks[0].id,
    name: ws.notebooks[0].name,
    cells: ws.notebooks[0].cells,
  };
}

// --- Page helpers ------------------------------------------------------------

function cellCard(page, index) {
  return page.locator('.notebook-cell').nth(index);
}

function cellPrompt(page, index) {
  return cellCard(page, index).locator('.cell-prompt');
}

function cellOutputLines(page, index) {
  return cellCard(page, index).locator('.cell-output .output-line').allTextContents();
}

async function openWorkspace(page, appUrl, ws) {
  await h.seedStorage(page, { np_notebook_state: JSON.stringify(ws) });
  await page.goto(appUrl, { timeout: 60000 });
  await h.waitForApp(page);
}

async function exportJson(page) {
  return h.captureDownload(page, async () => {
    await page.click('#btnExportMenu');
    await page.click('#exportJson');
  });
}

async function exportHtml(page) {
  return h.captureDownload(page, async () => {
    await page.click('#btnExportMenu');
    await page.click('#exportHtml');
  });
}

async function saveNb(page) {
  return h.captureDownload(page, async () => {
    await page.click('#btnSaveNotebook');
  });
}

async function importDocument(page, name, text) {
  await page.setInputFiles('#fileInput', {
    name: name,
    mimeType: 'application/json',
    buffer: Buffer.from(text, 'utf8'),
  });
}

async function expectImportError(page, fragment) {
  await expect.poll(() => h.readToast(page), { timeout: 15000 })
    .toContain('Error opening file:');
  await expect.poll(() => h.readToast(page), { timeout: 15000 }).toContain(fragment);
}

async function waitForRunToSettle(page, index) {
  await expect.poll(() => cellPrompt(page, index).textContent(), { timeout: 60000 })
    .not.toBe('[*]');
}

for (const origin of ORIGINS) {
  test.describe(`phase4a-format @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S5-01: .nb and JSON are the same versioned document shape.
    // ---------------------------------------------------------------
    test('S5-01 N08: .nb and JSON export the versioned document shape', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installNoPicker(page); // API-boundary double: fallback download path
      await openWorkspace(page, appUrl, h.fixtureWorkspace());

      const json = await exportJson(page);
      const nb = await saveNb(page);
      const parsedJson = JSON.parse(json.bytes);
      const parsedNb = JSON.parse(nb.bytes);

      expect(parsedJson).toEqual(parsedNb);
      expect(nb.bytes).toBe(json.bytes); // same document bytes, different filename
      expect(Object.keys(parsedJson)).toEqual(['format', 'formatVersion', 'id', 'name', 'cells']);
      expect(parsedJson.format).toBe('notebook-studio');
      expect(parsedJson.formatVersion).toBe(1);
      expect(parsedJson.name).toBe('alpha.nb');
      expect(parsedJson.cells).toHaveLength(2);
      for (const c of parsedJson.cells) {
        expect(Object.keys(c)).toEqual(['id', 'type', 'language', 'content', 'executionCount']);
      }
      for (const banned of ['outputModel', 'lastExecutionTime', 'isEditingMd', '__runGen', '__runState']) {
        expect(json.bytes).not.toContain(banned);
      }
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-02: exact JSON round trip (id/name/cells/order/counts).
    // ---------------------------------------------------------------
    test('S5-02 N08: JSON round trip preserves every documented field', async ({ page, browser }) => {
      const mon = h.trackErrors(page, origin);
      await h.installNoPicker(page);
      const roundTripWs = workspace([
        cell('rt-md', 'markdown', '# Title\n\n```js\nnot code\n```\n'),
        cell('rt-py', 'python', 'print("h\u00e9llo")\n', 3),
        cell('rt-js', 'javascript', 'return "\u{1F600}";'),
        cell('rt-html', 'html', '<div>hi</div>'),
        cell('rt-json', 'json', '{"a": 1}'),
        cell('rt-yaml', 'yaml', 'a: 1'),
        cell('rt-sql', 'sql', 'SELECT 1;'),
      ], 'nb-roundtrip', 'round-trip.nb');
      await openWorkspace(page, appUrl, roundTripWs);

      const first = await exportJson(page);
      const firstDoc = JSON.parse(first.bytes);

      // A fresh context has an empty workspace (random starter ids), so the
      // imported notebook id cannot collide and must be preserved.
      const ctx = await browser.newContext();
      const page2 = await ctx.newPage();
      const mon2 = h.trackErrors(page2, origin);
      try {
        await page2.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(page2);
        const err2Before = await h.errorCount(page2);
        await importDocument(page2, 'round-trip.nb', first.bytes);
        await expect.poll(() => h.activeTabName(page2), { timeout: 15000 })
          .toBe('round-trip.nb');

        const second = await exportJson(page2);
        const secondDoc = JSON.parse(second.bytes);
        expect(second.bytes).toBe(first.bytes); // byte-exact round trip
        expect(secondDoc).toEqual(firstDoc);
        expect(secondDoc.id).toBe('nb-roundtrip');
        expect(secondDoc.cells.map((c) => c.id)).toEqual(firstDoc.cells.map((c) => c.id));
        expect(await h.errorCount(page2)).toBe(err2Before); // no repair notes
        mon2.expectNone();
      } finally {
        await ctx.close();
      }
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-03: legacy documents and workspace-shaped state still import.
    // -----------------------------------------------------------------
    test('S5-03a N08: a legacy document imports unchanged', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, h.soloWorkspace());

      const legacy = {
        id: 'legacy-1',
        name: 'legacy.nb',
        cells: [
          { id: 'l1', type: 'markdown', content: '# L' },
          { id: 'l2', type: 'code', language: 'js', content: 'return 1;', executionCount: 2 },
        ],
      };
      await importDocument(page, 'legacy.nb', JSON.stringify(legacy));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('legacy.nb');
      expect(await h.cellCount(page)).toBe(2);
      expect(await h.cellLanguage(page, 0)).toBe('markdown');
      expect(await h.cellLanguage(page, 1)).toBe('javascript');
      mon.expectNone();
    });

    test('S5-03b N08: workspace-shaped state imports valid tabs and drops invalid ones', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      const workspaceDoc = {
        activeId: 'w2',
        notebooks: [
          { id: 'w1', name: 'w1.nb', cells: [cell('w1c', 'python', 'print(1)')] },
          { id: 'w2', name: 'w2.nb', cells: [cell('w2c', 'javascript', 'return 2;')] },
          { id: 'bad', name: 'bad.nb', cells: 'not an array' },
        ],
      };
      await importDocument(page, 'workspace.nb', JSON.stringify(workspaceDoc));
      await expect.poll(() => h.tabCount(page), { timeout: 15000 }).toBe(3);
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('w2.nb');
      expect(await h.cellCount(page)).toBe(1);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-04: format/version guards are atomic; cell repairs stay local.
    // ---------------------------------------------------------------
    test('S5-04 N08: unknown format/version is rejected atomically', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, h.soloWorkspace());
      const beforeTabs = await h.tabCount(page);
      const beforeCells = await h.cellCount(page);

      const base = { format: 'notebook-studio', id: 'x', name: 'x.nb', cells: [] };
      const cases = [
        { doc: { ...base, formatVersion: 2 }, fragment: 'Unsupported notebook formatVersion: 2' },
        { doc: { ...base, formatVersion: '1' }, fragment: 'Unsupported notebook formatVersion: 1' },
        { doc: { ...base, formatVersion: 0 }, fragment: 'Unsupported notebook formatVersion: 0' },
        { doc: { ...base, formatVersion: 1.5 }, fragment: 'Unsupported notebook formatVersion: 1.5' },
        { doc: { ...base, formatVersion: null }, fragment: 'Unsupported notebook formatVersion: null' },
        { doc: { ...base, formatVersion: true }, fragment: 'Unsupported notebook formatVersion: true' },
        { doc: { format: 'notebook-studio', id: 'x', name: 'x.nb', cells: [] },
          fragment: 'missing formatVersion' },
        { doc: { formatVersion: 1, id: 'x', name: 'x.nb', cells: [] },
          fragment: 'formatVersion but no format' },
        { doc: { format: 'other', formatVersion: 1, id: 'x', name: 'x.nb', cells: [] },
          fragment: 'Unsupported notebook format: other' },
        { doc: { ...base, formatVersion: 1, cells: {} },
          fragment: 'No "cells" array found' },
      ];

      for (let i = 0; i < cases.length; i++) {
        await importDocument(page, 'bad-' + i + '.nb', JSON.stringify(cases[i].doc));
        await expectImportError(page, cases[i].fragment);
        expect(await h.tabCount(page)).toBe(beforeTabs);
        expect(await h.cellCount(page)).toBe(beforeCells);
      }

      // Repairs are local to a valid document: duplicate cell ids regenerate,
      // aliases normalize, unknown language falls back to python.
      const repair = {
        format: 'notebook-studio',
        formatVersion: 1,
        id: 'repair-1',
        name: 'repair.nb',
        cells: [
          { id: 'dup', type: 'code', language: 'py', content: 'x = 1' },
          { id: 'dup', type: 'code', language: 'md', content: '# m' },
          { id: 'u', type: 'code', language: 'foobar', content: 'z' },
        ],
      };
      await importDocument(page, 'repair.nb', JSON.stringify(repair));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('repair.nb');
      expect(await h.cellCount(page)).toBe(3);
      expect(await h.cellLanguage(page, 0)).toBe('python');
      expect(await h.cellLanguage(page, 1)).toBe('markdown');
      expect(await h.cellLanguage(page, 2)).toBe('python');

      const exported = JSON.parse((await exportJson(page)).bytes);
      expect(new Set(exported.cells.map((c) => c.id)).size).toBe(3);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-04b: importing the same document twice keeps both tabs and
    // regenerates the second notebook id (collision repair).
    // ---------------------------------------------------------------
    test('S5-04b N08: a notebook-id collision is repaired, not merged', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, h.soloWorkspace());
      const doc = {
        format: 'notebook-studio',
        formatVersion: 1,
        id: 'collide-1',
        name: 'collide.nb',
        cells: [cell('cc', 'javascript', 'return 1;')],
      };

      await importDocument(page, 'collide.nb', JSON.stringify(doc));
      await expect.poll(() => h.tabCount(page), { timeout: 15000 }).toBe(2);
      const first = JSON.parse((await exportJson(page)).bytes);
      expect(first.id).toBe('collide-1');

      const errBefore = await h.errorCount(page);
      await importDocument(page, 'collide.nb', JSON.stringify(doc));
      await expect.poll(() => h.tabCount(page), { timeout: 15000 }).toBe(3);
      const second = JSON.parse((await exportJson(page)).bytes);
      expect(second.id).not.toBe('collide-1');
      expect(await h.errorCount(page)).toBe(errBefore + 1);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-04c: a collision-repaired notebook that the file marks active
    // stays active (activeId follows the regenerated id).
    // ---------------------------------------------------------------
    test('S5-04c N08: a collision-repaired active notebook stays active', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('existing', 'javascript', 'return 0;'),
      ], 'w2', 'existing-w2.nb'));

      const doc = {
        activeId: 'w2',
        notebooks: [
          { id: 'w2', name: 'imported-w2.nb', cells: [cell('iw', 'javascript', 'return 1;')] },
          { id: 'other', name: 'other.nb', cells: [cell('ot', 'javascript', 'return 2;')] },
        ],
      };
      await importDocument(page, 'collide-workspace.nb', JSON.stringify(doc));
      await expect.poll(() => h.tabCount(page), { timeout: 15000 }).toBe(3);
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('imported-w2.nb');

      const exported = JSON.parse((await exportJson(page)).bytes);
      expect(exported.id).not.toBe('w2');
      expect(exported.name).toBe('imported-w2.nb');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-05: exports are committed-only snapshots and never write storage.
    // ---------------------------------------------------------------
    test('S5-05 N05: exports use the committed snapshot, never a pending run', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installNoPicker(page);
      await openWorkspace(page, appUrl, workspace([
        cell('snap-a', 'javascript', "return 'COMMITTED';"),
        cell('snap-b', 'javascript', "return 'OTHER';"),
      ]));

      await h.runCell(page, 0);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[1]');
      expect(await cellOutputLines(page, 0)).toEqual(['Out: COMMITTED']);
      await h.runCell(page, 1);
      await expect.poll(() => cellPrompt(page, 1).textContent(), { timeout: 60000 }).toBe('[2]');
      expect(await cellOutputLines(page, 1)).toEqual(['Out: OTHER']);

      // Clear the committed output by starting a new run, and edit the source
      // before that run so it is a genuine pending snapshot. Six seconds gives
      // the exports a wide margin before the run can commit and save.
      await h.editCell(page, 0,
        'await new Promise(function(r) { setTimeout(r, 6000); });\nreturn \'LATE\';');
      await h.runCell(page, 0);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');

      // Let the edit's autosave settle, then prove the exports do not change
      // storage at all (byte-identical before/after).
      await expect.poll(async () => {
        const raw = await h.readStorage(page, 'np_notebook_state');
        return raw !== null && raw.indexOf('6000') !== -1;
      }, { timeout: 15000 }).toBe(true);
      const storageBefore = await h.readStorage(page, 'np_notebook_state');

      const json = JSON.parse((await exportJson(page)).bytes);
      expect(json.cells[0].executionCount).toBe(null);
      expect(json.cells[1].executionCount).toBe(2);
      expect(Object.keys(json.cells[0])).toEqual(
        ['id', 'type', 'language', 'content', 'executionCount']);

      const html = await exportHtml(page);
      expect(html.bytes).toContain('Out: OTHER');
      expect(html.bytes).not.toContain('Out: COMMITTED');
      expect(html.bytes).not.toContain('[*]');

      // Exports never persist anything, including the document envelope.
      const storageAfter = await h.readStorage(page, 'np_notebook_state');
      expect(storageAfter).toBe(storageBefore);
      const stored = JSON.parse(storageAfter);
      expect(stored.schemaVersion === undefined || stored.schemaVersion === 1).toBe(true);
      expect(stored.format).toBeUndefined();
      expect(stored.formatVersion).toBeUndefined();

      await waitForRunToSettle(page, 0);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-06: existing import limits still reject before any mutation.
    // ---------------------------------------------------------------
    test('S5-06 N08: binary/oversize/cell-limit/invalid JSON are rejected', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, h.soloWorkspace());
      const beforeTabs = await h.tabCount(page);
      const beforeCells = await h.cellCount(page);

      const nul = 'binary\u0000data';
      await importDocument(page, 'nul.nb', nul);
      await expectImportError(page, 'binary');
      expect(await h.tabCount(page)).toBe(beforeTabs);
      expect(await h.cellCount(page)).toBe(beforeCells);

      const huge = JSON.stringify({
        cells: [{ id: 'h', type: 'code', language: 'python',
          content: 'x'.repeat(5 * 1024 * 1024 + 10) }],
      });
      await importDocument(page, 'huge.nb', huge);
      await expectImportError(page, 'import limit');
      expect(await h.tabCount(page)).toBe(beforeTabs);

      const tooMany = JSON.stringify({
        cells: Array.from({ length: 5001 }, (_, i) => ({
          id: 'c' + i, type: 'code', language: 'python', content: '1',
        })),
      });
      await importDocument(page, 'cells.nb', tooMany);
      await expectImportError(page, 'cell import limit');
      expect(await h.tabCount(page)).toBe(beforeTabs);

      await importDocument(page, 'invalid.nb', 'not json {');
      await expectImportError(page, 'not valid JSON');
      expect(await h.tabCount(page)).toBe(beforeTabs);
      expect(await h.cellCount(page)).toBe(beforeCells);
      mon.expectNone();
    });
  });
}
