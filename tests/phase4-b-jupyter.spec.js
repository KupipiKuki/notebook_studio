// Phase 4 P4-B Jupyter matrix (docs/remediation/Notebook_Studio_Phase4_Handoff.md §6).
// Rows S5-07..S5-12 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts, synthetic storage). Guard validation is offline against the
// vendored official nbformat 4.4 schema (tests/fixtures + helpers). NB_APP_PATH
// runs the whole spec against the byte-exact P4-A app for the negative control.
//
// No app test hooks; no .skip/.only; no fixed sleeps. CDN doubles are labeled
// API-boundary fixtures (Pyodide renderer path, sql.js).

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';
import { validateNbformat } from './helpers/nbformat-validate.js';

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

function workspace(cells, id = 'nbP4B', name = 'phase4b.nb') {
  return { activeId: id, notebooks: [{ id: id, name: name, cells: cells }] };
}

function ipynbDoc(cells, metadata = {}) {
  return { cells: cells, metadata: metadata, nbformat: 4, nbformat_minor: 4 };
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

async function exportIpynb(page) {
  return h.captureDownload(page, async () => {
    await page.click('#btnExportMenu');
    await page.click('#exportIpynb');
  });
}

async function importDocument(page, name, text) {
  await page.setInputFiles('#fileInput', {
    name: name,
    mimeType: 'application/json',
    buffer: Buffer.from(text, 'utf8'),
  });
}

async function runAndWait(page, index) {
  await h.runCell(page, index);
  await expect.poll(() => cellPrompt(page, index).textContent(), { timeout: 60000 })
    .toMatch(/^\[\*\]$|^\[\d+\]$|^\[!\]$/);
  await expect.poll(() => cellPrompt(page, index).textContent(), { timeout: 60000 }).not.toBe('[*]');
}

async function exportInNewContext(browser, appUrl, origin, ws) {
  const ctx = await browser.newContext();
  try {
    const page = await ctx.newPage();
    const mon = h.trackErrors(page, origin);
    await h.seedStorage(page, { np_notebook_state: JSON.stringify(ws) });
    await page.goto(appUrl, { timeout: 60000 });
    await h.waitForApp(page);
    const dl = await exportIpynb(page);
    mon.expectNone();
    return JSON.parse(dl.bytes);
  } finally {
    await ctx.close();
  }
}

function flattenOutputs(outputs) {
  return (outputs || []).map(function(o) {
    if (o.output_type === 'stream') {
      return { kind: 'stream', name: o.name,
        text: Array.isArray(o.text) ? o.text.join('') : o.text };
    }
    const data = o.data || {};
    if (typeof data['image/png'] === 'string') return { kind: 'png', data: data['image/png'] };
    const text = data['text/plain'];
    if (typeof text === 'string' || Array.isArray(text)) {
      return { kind: 'text', text: Array.isArray(text) ? text.join('') : text };
    }
    return { kind: 'other', type: o.output_type };
  });
}

function normalizedCells(doc) {
  return doc.cells.map(function(c) {
    return {
      type: c.cell_type,
      source: Array.isArray(c.source) ? c.source.join('') : c.source,
      language: c.metadata && c.metadata.notebook_studio
        ? c.metadata.notebook_studio.language : null,
      cellId: c.metadata && c.metadata.notebook_studio
        ? c.metadata.notebook_studio.cellId : null,
      executionCount: c.execution_count === undefined ? null : c.execution_count,
      outputs: flattenOutputs(c.outputs),
    };
  });
}

for (const origin of ORIGINS) {
  test.describe(`phase4b-jupyter @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S5-07: the export validates against the official 4.4 schema, and
    // the validator is proven non-vacuous with invalid fixtures.
    // ---------------------------------------------------------------
    test('S5-07 N09: exported .ipynb validates against nbformat 4.4', async ({ browser }) => {
      const doc = await exportInNewContext(browser, appUrl, origin, workspace([
        cell('m1', 'markdown', '# Title'),
        cell('j1', 'javascript', 'return 1;'),
        cell('p1', 'python', 'print(1)'),
      ]));
      expect(validateNbformat(doc)).toEqual([]);
      expect(doc.nbformat).toBe(4);
      expect(doc.nbformat_minor).toBe(4);
      const markdownCell = doc.cells[0];
      expect(markdownCell.cell_type).toBe('markdown');
      expect('outputs' in markdownCell).toBe(false);
      expect('execution_count' in markdownCell).toBe(false);
      for (const codeCell of doc.cells.slice(1)) {
        expect(codeCell.cell_type).toBe('code');
        expect(Array.isArray(codeCell.outputs)).toBe(true);
      }

      const bad = [
        { ...doc, nbformat: 3 },
        { ...doc, nbformat: 4.5 },
        { ...doc, cells: [{ cell_type: 'bogus', metadata: {}, source: '' }] },
        { ...doc, cells: [{ cell_type: 'markdown', metadata: {}, source: '# x', outputs: [] }] },
        { ...doc, cells: [{ cell_type: 'code', metadata: {}, source: '', outputs: {},
          execution_count: null }] },
        { ...doc, cells: [{ cell_type: 'code', metadata: {}, source: '',
          execution_count: null }] },
        { ...doc, cells: [{ cell_type: 'code', metadata: {}, source: '', execution_count: null,
          outputs: [{ output_type: 'bogus', data: {}, metadata: {} }] }] },
        { ...doc, metadata: { language_info: { version: '3.12' } } },
        { ...doc, toString: 'inherited-key-probe' },
        { ...doc, cells: [{ cell_type: 'markdown', metadata: {}, source: '# x',
          toString: 'inherited-key-probe' }] },
      ];
      const noNbformat = { ...doc };
      delete noNbformat.nbformat;
      bad.push(noNbformat);
      for (const candidate of bad) {
        expect(validateNbformat(candidate).length).toBeGreaterThan(0);
      }
    });

    // ---------------------------------------------------------------
    // S5-08: text and PNG outputs are preserved; HTML/CSS previews are
    // replaced by a plain note; tables flatten to text/plain.
    // ---------------------------------------------------------------
    test('S5-08 N09: committed text and PNG outputs are preserved', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideDouble(page);
      await h.installSqlDouble(page);
      await openWorkspace(page, appUrl, workspace([
        cell('js', 'javascript', "console.log('OUT-A');\nconsole.error('ERR-A');\nreturn 'RESULT-A';"),
        cell('py', 'python', "import matplotlib.pyplot as plt\nplt.plot([1, 2])\nprint('PY-OUT')"),
        cell('sq', 'sql', 'SELECT * FROM t;'),
        cell('ht', 'html', '<b>preview</b>'),
        cell('cs', 'css', '.p4b { color: rgb(1, 2, 3); }'),
      ]));

      for (let i = 0; i < 5; i++) await runAndWait(page, i);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[2]');
      expect(await cellPrompt(page, 2).textContent()).toBe('[3]');
      expect(await cellPrompt(page, 3).textContent()).toBe('[4]');
      expect(await cellPrompt(page, 4).textContent()).toBe('[5]');

      const doc = JSON.parse((await exportIpynb(page)).bytes);
      expect(validateNbformat(doc)).toEqual([]);

      const js = flattenOutputs(doc.cells[0].outputs);
      expect(js).toContainEqual({ kind: 'stream', name: 'stdout', text: 'OUT-A\n' });
      expect(js).toContainEqual({ kind: 'stream', name: 'stderr', text: '\u274c ERR-A\n' });
      expect(js).toContainEqual({ kind: 'text', text: 'RESULT-A' });
      expect(doc.cells[0].execution_count).toBe(1);

      const py = flattenOutputs(doc.cells[1].outputs);
      expect(py).toContainEqual({ kind: 'stream', name: 'stdout', text: 'PY-STDOUT\n' });
      expect(py).toContainEqual({ kind: 'text', text: 'PY-RESULT' });
      expect(py).toContainEqual({ kind: 'png', data: h.TEST_PNG_B64 });

      const sql = flattenOutputs(doc.cells[2].outputs);
      expect(sql.some((o) => o.kind === 'text' && o.text.indexOf('id\tname') !== -1)).toBe(true);
      expect(sql.some((o) => o.kind === 'text' && o.text.indexOf('alpha') !== -1)).toBe(true);

      const html = flattenOutputs(doc.cells[3].outputs);
      expect(html).toContainEqual({ kind: 'text',
        text: 'HTML/CSS preview omitted from .ipynb export (not portable)' });

      const css = flattenOutputs(doc.cells[4].outputs);
      expect(css).toContainEqual({ kind: 'text',
        text: 'HTML/CSS preview omitted from .ipynb export (not portable)' });

      const bytes = JSON.stringify(doc);
      expect(bytes).not.toContain('outputModel');
      expect(bytes).not.toContain('lastExecutionTime');
      expect(bytes).not.toContain('data:image/png');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-08b: a pending run exports a null count and no outputs.
    // ---------------------------------------------------------------
    test('S5-08b N09: a pending run never exports a stale Jupyter count', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('r', 'javascript', "return 'ONE';"),
      ]));
      await runAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');

      await h.editCell(page, 0,
        'await new Promise(function(r) { setTimeout(r, 6000); });\nreturn \'LATE\';');
      await h.runCell(page, 0);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');

      const doc = JSON.parse((await exportIpynb(page)).bytes);
      expect(validateNbformat(doc)).toEqual([]);
      expect(doc.cells[0].execution_count).toBe(null);
      expect(doc.cells[0].outputs).toEqual([]);

      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 })
        .not.toBe('[*]');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-09: language metadata is explicit; a polyglot notebook never
    // claims Python equivalence.
    // ---------------------------------------------------------------
    test('S5-09 N09: polyglot language metadata is explicit', async ({ browser }) => {
      const mixed = await exportInNewContext(browser, appUrl, origin, workspace([
        cell('m', 'markdown', '# M'),
        cell('j', 'javascript', 'return 1;'),
        cell('p', 'python', 'print(1)'),
      ]));
      expect(mixed.metadata.kernelspec).toBeUndefined();
      expect(mixed.metadata.language_info).toBeUndefined();
      expect(mixed.metadata.notebook_studio.polyglot).toBe(true);
      expect(mixed.metadata.notebook_studio.languages).toEqual(['javascript', 'python']);
      expect(mixed.cells[1].metadata.notebook_studio.language).toBe('javascript');
      expect(mixed.cells[1].metadata.notebook_studio.cellId).toBe('j');
      expect(mixed.cells[2].metadata.notebook_studio.language).toBe('python');

      const pythonOnly = await exportInNewContext(browser, appUrl, origin, workspace([
        cell('py', 'python', 'print(1)'),
      ]));
      expect(pythonOnly.metadata.language_info.name).toBe('python');
      expect(pythonOnly.metadata.kernelspec.name).toBe('python3');
      expect(pythonOnly.metadata.notebook_studio.polyglot).toBe(false);
      expect(pythonOnly.metadata.notebook_studio.languages).toEqual(['python']);

      const jsOnly = await exportInNewContext(browser, appUrl, origin, workspace([
        cell('js', 'javascript', 'return 1;'),
      ]));
      expect(jsOnly.metadata.language_info.name).toBe('javascript');
      expect(jsOnly.metadata.kernelspec.language).toBe('javascript');

      const markdownOnly = await exportInNewContext(browser, appUrl, origin, workspace([
        cell('md', 'markdown', '# only'),
      ]));
      expect(markdownOnly.metadata.language_info).toBeUndefined();
      expect(markdownOnly.metadata.kernelspec).toBeUndefined();
      expect(markdownOnly.metadata.notebook_studio.languages).toEqual([]);
    });

    // ---------------------------------------------------------------
    // S5-10: import honors per-cell and notebook language metadata, keeps
    // our cell ids, maps raw/unknown with a repair, and preserves source.
    // ---------------------------------------------------------------
    test('S5-10 N09: language-aware .ipynb import', async ({ page, browser }) => {
      const mon = h.trackErrors(page, origin);
      const mixed = await exportInNewContext(browser, appUrl, origin, workspace([
        cell('m1', 'markdown', '# M'),
        cell('j1', 'javascript', 'var x = 1;'),
        cell('p1', 'python', 'print(1)'),
      ]));

      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);
      await importDocument(page, 'mixed.ipynb', JSON.stringify(mixed));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('mixed.nb');
      expect(await h.cellLanguage(page, 0)).toBe('markdown');
      expect(await h.cellLanguage(page, 1)).toBe('javascript');
      expect(await h.cellLanguage(page, 2)).toBe('python');
      expect(await h.getCellContent(page, 1)).toBe('var x = 1;');

      const json = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      });
      const exported = JSON.parse(json.bytes);
      expect(exported.cells.map((c) => c.id)).toEqual(['m1', 'j1', 'p1']);

      const jsDoc = ipynbDoc([
        { cell_type: 'code', metadata: {}, source: 'var y = 2;', execution_count: null, outputs: [] },
      ], { language_info: { name: 'javascript' } });
      await importDocument(page, 'foreign-js.ipynb', JSON.stringify(jsDoc));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('foreign-js.nb');
      expect(await h.cellLanguage(page, 0)).toBe('javascript');
      expect(await h.getCellContent(page, 0)).toBe('var y = 2;');

      const sqlDoc = ipynbDoc([
        { cell_type: 'code', metadata: {}, source: 'SELECT 1;', execution_count: null, outputs: [] },
      ], { kernelspec: { name: 'sql', display_name: 'SQL', language: 'sql' } });
      await importDocument(page, 'foreign-sql.ipynb', JSON.stringify(sqlDoc));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('foreign-sql.nb');
      expect(await h.cellLanguage(page, 0)).toBe('sql');

      const errBefore = await h.errorCount(page);
      const unknownDoc = ipynbDoc([
        { cell_type: 'code', metadata: {}, source: 'x = 1', execution_count: null, outputs: [] },
      ], { language_info: { name: 'ruby' } });
      await importDocument(page, 'foreign-unknown.ipynb', JSON.stringify(unknownDoc));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('foreign-unknown.nb');
      expect(await h.cellLanguage(page, 0)).toBe('python');
      expect(await h.errorCount(page)).toBe(errBefore + 1);

      const errRaw = await h.errorCount(page);
      const rawDoc = ipynbDoc([
        { cell_type: 'raw', metadata: {}, source: 'raw text' },
      ]);
      await importDocument(page, 'foreign-raw.ipynb', JSON.stringify(rawDoc));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('foreign-raw.nb');
      expect(await h.cellLanguage(page, 0)).toBe('markdown');
      expect(await h.getCellContent(page, 0)).toBe('raw text');
      expect(await h.errorCount(page)).toBe(errRaw + 1);

      // Fractional counts and markdown-cell counts are not valid; both import
      // as no count and re-export as null.
      const countDoc = ipynbDoc([
        { cell_type: 'code', metadata: {}, source: 'x = 1', execution_count: 1.5, outputs: [] },
        { cell_type: 'markdown', metadata: {}, source: '# m', execution_count: 7 },
      ]);
      await importDocument(page, 'counts.ipynb', JSON.stringify(countDoc));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('counts.nb');
      expect(await cellPrompt(page, 0).textContent()).toBe('[ ]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[ ]');
      const countsJson = JSON.parse((await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      })).bytes);
      expect(countsJson.cells[0].executionCount).toBe(null);
      expect(countsJson.cells[1].executionCount).toBe(null);

      // A fractional count from a legacy .nb document is normalized to null on
      // import and on both exports (the Jupyter document stays schema-valid).
      const fracDoc = {
        format: 'notebook-studio',
        formatVersion: 1,
        id: 'frac-nb',
        name: 'frac.nb',
        cells: [{ id: 'fr', type: 'code', language: 'python', content: 'x = 1',
          executionCount: 1.5 }],
      };
      await importDocument(page, 'frac.nb', JSON.stringify(fracDoc));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('frac.nb');
      expect(await cellPrompt(page, 0).textContent()).toBe('[ ]');
      const fracJson = JSON.parse((await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      })).bytes);
      expect(fracJson.cells[0].executionCount).toBe(null);
      const fracIpynb = JSON.parse((await exportIpynb(page)).bytes);
      expect(validateNbformat(fracIpynb)).toEqual([]);
      expect(fracIpynb.cells[0].execution_count).toBe(null);

      // Atomic rejection: nbformat 3 and a missing nbformat must not mutate
      // the workspace or import a partial notebook.
      const tabsBeforeBad = await h.tabCount(page);
      await importDocument(page, 'nb3.ipynb', JSON.stringify({
        cells: [], metadata: {}, nbformat: 3, nbformat_minor: 0,
      }));
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toContain('Unsupported Jupyter nbformat: 3');
      expect(await h.tabCount(page)).toBe(tabsBeforeBad);

      await importDocument(page, 'nbmissing.ipynb', JSON.stringify({
        cells: [], metadata: {},
      }));
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toContain('Unsupported Jupyter nbformat');
      expect(await h.tabCount(page)).toBe(tabsBeforeBad);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-11: export -> import -> export preserves documented fields and
    // is byte-stable after the first output-block normalization.
    // ---------------------------------------------------------------
    test('S5-11 N09: Jupyter round trip preserves documented fields', async ({ page, browser }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideDouble(page);
      await openWorkspace(page, appUrl, workspace([
        cell('m1', 'markdown', '# Round trip'),
        cell('j1', 'javascript', "console.log('JS-OUT');\nreturn 'JS-RESULT';"),
        cell('p1', 'python', "import matplotlib.pyplot as plt\nplt.plot([1])\nprint('PY-OUT')"),
      ]));
      await runAndWait(page, 1);
      await runAndWait(page, 2);
      const first = JSON.parse((await exportIpynb(page)).bytes);
      expect(validateNbformat(first)).toEqual([]);

      const ctx2 = await browser.newContext();
      const page2 = await ctx2.newPage();
      try {
        await page2.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(page2);
        await importDocument(page2, 'roundtrip.ipynb', JSON.stringify(first));
        await expect.poll(() => h.activeTabName(page2), { timeout: 15000 }).toBe('roundtrip.nb');
        const second = JSON.parse((await exportIpynb(page2)).bytes);
        expect(validateNbformat(second)).toEqual([]);
        expect(normalizedCells(second)).toEqual(normalizedCells(first));

        const ctx3 = await browser.newContext();
        const page3 = await ctx3.newPage();
        try {
          await page3.goto(appUrl, { timeout: 60000 });
          await h.waitForApp(page3);
          await importDocument(page3, 'roundtrip.ipynb', JSON.stringify(second));
          await expect.poll(() => h.activeTabName(page3), { timeout: 15000 }).toBe('roundtrip.nb');
          const third = await exportIpynb(page3);
          expect(third.bytes).toBe(JSON.stringify(second, null, 2));
        } finally {
          await ctx3.close();
        }
      } finally {
        await ctx2.close();
      }
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-12: hostile/unsupported outputs are ignored, never executed, and
    // only a strictly valid PNG is rendered.
    // ---------------------------------------------------------------
    test('S5-12 N09: hostile .ipynb outputs are ignored safely', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);
      const oversized = 'A'.repeat(Math.ceil((2 * 1024 * 1024 + 1) / 3) * 4);
      const hostile = ipynbDoc([
        {
          cell_type: 'code',
          metadata: { notebook_studio: { language: 'python', cellId: 'h1' } },
          source: 'x',
          execution_count: null,
          outputs: [
            { output_type: 'stream', name: 'stdout', text: 'SAFE\n' },
            { output_type: 'display_data',
              data: { 'text/html': '<script>window.__pwned = 1;</script>' }, metadata: {} },
            { output_type: 'display_data', data: { 'image/png': 'not-base64!!' }, metadata: {} },
            { output_type: 'display_data',
              data: { 'application/javascript': 'window.__pwned = 2;' }, metadata: {} },
            { output_type: 'error', ename: 'E', evalue: 'boom', traceback: ['boom'] },
            { output_type: 'display_data', data: { 'image/png': h.TEST_PNG_B64 }, metadata: {} },
            { output_type: 'display_data', data: { 'image/png': oversized }, metadata: {} },
          ],
        },
      ], { language_info: { name: 'python' } });

      const errBefore = await h.errorCount(page);
      await importDocument(page, 'hostile.ipynb', JSON.stringify(hostile));
      await expect.poll(() => h.activeTabName(page), { timeout: 15000 }).toBe('hostile.nb');
      expect(await cellOutputLines(page, 0)).toEqual(['SAFE']);
      expect(await cellCard(page, 0).locator('.cell-output img').count()).toBe(1);
      await expect(cellCard(page, 0).locator('.cell-output iframe')).toHaveCount(0);
      expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
      expect(await h.errorCount(page)).toBeGreaterThanOrEqual(errBefore + 1);
      const logText = await page.locator('#errorLogList').textContent();
      expect((logText.match(/image\/png ignored/g) || []).length).toBeGreaterThanOrEqual(2);
      expect(logText).toContain('unsupported MIME payload ignored');
      mon.expectNone();
    });
  });
}
