// Phase 3 P3-E runtime limits (docs/remediation/Notebook_Studio_Phase3_Handoff.md §16).
// Rows S4-26..S4-30 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts, synthetic storage). NB_APP_PATH runs the whole spec against
// the byte-exact P3-D app for the negative control.
//
// SQL rows use the labeled sql.js API-boundary double (scope/rows options).
// Timeout rows use Playwright's page clock to fast-forward the host timers
// instead of waiting. No app test hooks; no fixed test sleeps.

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];
const JS_TIMEOUT_MS = 10000;
const PYODIDE_TIMEOUT_MS = 30000;

// --- Synthetic fixtures ------------------------------------------------------

function cell(id, language, content) {
  return {
    id: id,
    type: language === 'markdown' ? 'markdown' : 'code',
    language: language,
    content: content,
    executionCount: null,
  };
}

function workspace(cells, id = 'nbP3E') {
  return { activeId: id, notebooks: [{ id: id, name: 'phase3e.nb', cells: cells }] };
}

function twoNotebookWorkspace(cellsA, cellsB) {
  return {
    activeId: 'nbA',
    notebooks: [
      { id: 'nbA', name: 'alpha.nb', cells: cellsA },
      { id: 'nbB', name: 'beta.nb', cells: cellsB },
    ],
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

async function runAndWait(page, index) {
  await h.runCell(page, index);
  await expect.poll(() => cellPrompt(page, index).textContent(), { timeout: 60000 })
    .toMatch(/^\[\*\]$|^\[\d+\]$|^\[!\]$/);
  await expect.poll(() => cellPrompt(page, index).textContent(), { timeout: 60000 }).not.toBe('[*]');
}

for (const origin of ORIGINS) {
  test.describe(`phase3e-runtime-limits @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S4-26: the SQL database is app-wide; the palette reset clears it.
    // ---------------------------------------------------------------
    test('S4-26 N19: app-wide SQL scope and Reset SQL Database', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installSqlDouble(page, { scope: true });
      await openWorkspace(page, appUrl, twoNotebookWorkspace(
        [cell('a', 'sql', 'CREATE TABLE t (v INTEGER);')],
        [cell('b', 'sql', 'SELECT v FROM t;')],
      ));

      await runAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect((await cellOutputLines(page, 0)).join('\n')).toContain('executed successfully');

      await h.switchToTab(page, 1);
      await runAndWait(page, 0);
      // The execution counter is app-global (documented), so this is [2].
      expect(await cellPrompt(page, 0).textContent()).toBe('[2]');
      const table = cellCard(page, 0).locator('.sql-result-table');
      expect(await table.count()).toBe(1);
      expect(await table.textContent()).toContain('1');

      await h.runPaletteCommand(page, 'Reset SQL Database');
      expect(await page.evaluate(() => window.__sqlDouble.closed)).toBe(1);

      await runAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[!]');
      expect((await cellOutputLines(page, 0)).join('\n')).toContain('no such table');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-27: SQL rendering is capped at 500 rows with an exact note.
    // ---------------------------------------------------------------
    test('S4-27 N19: SQL rows are capped at 500 with a truncation note', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const rows = [];
      for (let i = 1; i <= 600; i++) rows.push([i]);
      await h.installSqlDouble(page, { rows: rows });
      await openWorkspace(page, appUrl, workspace([
        cell('s', 'sql', 'SELECT n FROM seq;'),
      ]));

      await runAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellCard(page, 0).locator('.sql-result-table tbody tr').count()).toBe(500);
      expect((await cellOutputLines(page, 0)).join('\n'))
        .toContain('… 100 more rows not shown (limit 500)');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-28: a never-settling JS run times out and the realm stays dead.
    // ---------------------------------------------------------------
    test('S4-28 N19: pending JS runs time out and fail closed', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('a', 'javascript', "await new Promise(function() {});\nreturn 'X';"),
        cell('b', 'javascript', "return 'B';"),
      ]));

      await page.clock.install();
      await h.runCell(page, 0);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');
      await page.clock.fastForward(JS_TIMEOUT_MS);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[!]');
      expect((await cellOutputLines(page, 0)).join('\n'))
        .toContain('JavaScript execution timed out; reload the page');
      expect(await page.evaluate(() => document.querySelectorAll('iframe[data-nb-js-runner]').length))
        .toBe(1);

      await runAndWait(page, 1);
      expect(await cellPrompt(page, 1).textContent()).toBe('[!]');
      expect((await cellOutputLines(page, 1)).join('\n'))
        .toContain('JavaScript sandbox was terminated; reload the page');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-29: a hanging Pyodide loader times out; a retry loads cleanly.
    // ---------------------------------------------------------------
    test('S4-29 N19: Pyodide loader timeout and clean retry', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideQueueDouble(page, {
        hangFirstLoad: true,
        runs: [
          { match: 'RETRY', tag: 'R', stdout: 'PY-OK', result: 'OK' },
        ],
      });
      await openWorkspace(page, appUrl, workspace([
        cell('p', 'python', "# RETRY\nreturn 'OK';"),
      ]));

      await page.clock.install();
      await h.runCell(page, 0);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');
      await page.clock.fastForward(PYODIDE_TIMEOUT_MS);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[!]');
      expect((await cellOutputLines(page, 0)).join('\n'))
        .toContain('Pyodide load timed out; reload the page');

      await runAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 0)).toEqual(['PY-OK', 'Out: OK']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-30: a pending Python run is not cancellable (documented); the host
    // stays responsive and reload clears the transient state.
    // ---------------------------------------------------------------
    test('S4-30 N19: pending Python is not cancellable but does not wedge the host', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideQueueDouble(page, {
        runs: [
          { match: 'HANG', tag: 'H', hang: true },
        ],
      });
      await openWorkspace(page, appUrl, workspace([
        cell('p', 'python', "# HANG\nreturn 'X';"),
        cell('j', 'javascript', "return 'B';"),
      ]));

      await h.runCell(page, 0);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');
      await runAndWait(page, 1);
      expect(await cellPrompt(page, 1).textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 1)).toEqual(['Out: B']);
      expect(await cellPrompt(page, 0).textContent()).toBe('[*]');

      await page.reload();
      await h.waitForApp(page);
      expect(await cellPrompt(page, 0).textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 0)).toEqual([]);
      mon.expectNone();
    });
  });
}
