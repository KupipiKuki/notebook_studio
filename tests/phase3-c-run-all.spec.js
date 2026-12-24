// Phase 3 P3-C run-all matrix (docs/remediation/Notebook_Studio_Phase3_Handoff.md §14).
// Rows S4-13..S4-19 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts, synthetic storage). S4-13 is a baseline lock; S4-14..S4-19
// falsify the legacy live-array/false-summary/no-cancel behavior. NB_APP_PATH
// runs the whole spec against the byte-exact P3-B app for the negative control.
//
// No app test hooks. No .skip/.only. No fixed sleeps; slow cells use an
// in-cell setTimeout and interactions are poll-based. S4-18 removes the
// CDN-loaded DOMPurify global in the page (a labeled API-boundary manipulation)
// to exercise the Markdown fail-closed path without a network dependency.

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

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

function workspace(cells, id = 'nbP3C') {
  return { activeId: id, notebooks: [{ id: id, name: 'phase3c.nb', cells: cells }] };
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

const SLOW_A = [
  'await new Promise(function(r) { setTimeout(r, 2000); });',
  "console.log('RUN-A');",
  "return 'A';",
].join('\n');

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

async function waitToast(page, text) {
  await expect.poll(async () => page.locator('#toastMessage').textContent(), { timeout: 60000 })
    .toContain(text);
}

for (const origin of ORIGINS) {
  test.describe(`phase3c-run-all @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S4-13: run-all executes every cell in snapshot order (baseline lock;
    // legacy behavior also passes this row).
    // ---------------------------------------------------------------
    test('S4-13 N06: run-all executes all cells in order', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('a', 'javascript', "console.log('RUN-A');\nreturn 'A';"),
        cell('b', 'javascript', "console.log('RUN-B');\nreturn 'B';"),
        cell('c', 'javascript', "console.log('RUN-C');\nreturn 'C';"),
      ]));

      await page.click('#btnRunAll');
      await waitToast(page, 'All 3 cells executed!');

      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[2]');
      expect(await cellPrompt(page, 2).textContent()).toBe('[3]');
      expect(await cellOutputLines(page, 0)).toEqual(['RUN-A', 'Out: A']);
      expect(await cellOutputLines(page, 1)).toEqual(['RUN-B', 'Out: B']);
      expect(await cellOutputLines(page, 2)).toEqual(['RUN-C', 'Out: C']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-14: a failing cell does not stop the batch and the summary is
    // truthful.
    // ---------------------------------------------------------------
    test('S4-14 N06: run-all continues after a failure and reports it', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('a', 'javascript', "return 'A';"),
        cell('b', 'javascript', "throw new Error('BOOM');"),
        cell('c', 'javascript', "return 'C';"),
      ]));

      await page.click('#btnRunAll');
      await waitToast(page, '1 of 3 cells failed');

      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[!]');
      expect(await cellPrompt(page, 2).textContent()).toBe('[2]');
      expect((await cellOutputLines(page, 1)).join('\n')).toContain('BOOM');
      expect(await cellOutputLines(page, 2)).toEqual(['Out: C']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-15: a cell deleted during the batch is skipped explicitly; the
    // live array is never iterated.
    // ---------------------------------------------------------------
    test('S4-15 N06: deleting a pending cell skips it without shifting the batch', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('a', 'javascript', SLOW_A),
        cell('b', 'javascript', "return 'B';"),
        cell('c', 'javascript', "return 'C';"),
      ]));

      await page.click('#btnRunAll');
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');
      await cellCard(page, 1).locator('.cell-action-btn[data-action="delete"]').click();
      expect(await h.cellCount(page)).toBe(2);

      await waitToast(page, '2 of 3 cells executed (1 skipped)');
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[2]');
      expect(await cellOutputLines(page, 0)).toEqual(['RUN-A', 'Out: A']);
      expect(await cellOutputLines(page, 1)).toEqual(['Out: C']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-16: switching notebooks stops the batch before the next cell.
    // ---------------------------------------------------------------
    test('S4-16 N06: a notebook switch stops run-all', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, twoNotebookWorkspace(
        [cell('a', 'javascript', SLOW_A), cell('b', 'javascript', "return 'B';")],
        [cell('x', 'javascript', "return 'X';")],
      ));

      await page.click('#btnRunAll');
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');
      await h.switchToTab(page, 1);

      // nbB is untouched while the batch stops after A.
      expect(await cellPrompt(page, 0).textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 0)).toEqual([]);
      await waitToast(page, 'Run all stopped: notebook changed');

      await h.switchToTab(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[ ]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 1)).toEqual([]);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-17: the Stop control cancels between cells.
    // ---------------------------------------------------------------
    test('S4-17 N06: the Stop control cancels after the current cell', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('a', 'javascript', SLOW_A),
        cell('b', 'javascript', "return 'B';"),
      ]));

      await page.click('#btnRunAll');
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');
      await expect(page.locator('#btnRunAll span')).toHaveText('Stop');
      await expect(page.locator('#btnRunAll'))
        .toHaveAttribute('title', 'Stop after the current cell');
      await page.click('#btnRunAll'); // now the Stop control

      await waitToast(page, 'Run all cancelled after 1 of 2 cells');
      await expect(page.locator('#btnRunAll span')).toHaveText('Run All');
      await expect(page.locator('#btnRunAll'))
        .toHaveAttribute('title', 'Run all code cells (Shift+F5)');
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 1)).toEqual([]);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-18: JSON/YAML/Markdown failures propagate as [!] and are counted;
    // later cells still run.
    // ---------------------------------------------------------------
    test('S4-18 N06: parse/sanitize failures are counted and do not stop the batch', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('j1', 'javascript', "return 'ONE';"),
        cell('j2', 'json', '{bad json'),
        cell('y1', 'yaml', 'a: [unclosed'),
        cell('m1', 'markdown', '# heading'),
        cell('j3', 'javascript', "return 'TWO';"),
      ]));

      // Labeled API-boundary manipulation: remove the CDN global so the
      // Markdown executor takes its fail-closed sanitizer path.
      await page.evaluate(() => { window.DOMPurify = undefined; });
      const errBefore = await h.errorCount(page);

      await page.click('#btnRunAll');
      await waitToast(page, '3 of 5 cells failed');

      // Three failures must add exactly three Error Log entries (one logError
      // per failure; the executors must not log a duplicate).
      expect(await h.errorCount(page)).toBe(errBefore + 3);

      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[!]');
      expect(await cellPrompt(page, 2).textContent()).toBe('[!]');
      expect(await cellPrompt(page, 3).textContent()).toBe('[!]');
      expect(await cellPrompt(page, 4).textContent()).toBe('[2]');
      expect((await cellOutputLines(page, 1)).join('\n')).toContain('JSON Parse Error');
      expect((await cellOutputLines(page, 2)).join('\n')).toContain('YAML Parse Error');
      expect((await cellOutputLines(page, 3)).join('\n')).toContain('Markdown output withheld: HTML sanitizer unavailable');
      // Exactly one rendered error line per failing cell (commitRun must not
      // append a second copy of an already-rendered failure).
      expect(await cellCard(page, 1).locator('.output-line.output-error').count()).toBe(1);
      expect(await cellCard(page, 2).locator('.output-line.output-error').count()).toBe(1);
      expect(await cellCard(page, 3).locator('.output-line.output-error').count()).toBe(1);
      expect(await cellOutputLines(page, 4)).toEqual(['Out: TWO']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-19: Shift+F5 cancels between cells.
    // ---------------------------------------------------------------
    test('S4-19 N06: Shift+F5 cancels an active run-all', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('a', 'javascript', SLOW_A),
        cell('b', 'javascript', "return 'B';"),
      ]));

      await page.click('#btnRunAll');
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');
      // The active handler must consume the shortcut...
      const preventedActive = await page.evaluate(() => {
        const ev = new KeyboardEvent('keydown', {
          key: 'F5', shiftKey: true, bubbles: true, cancelable: true,
        });
        document.body.dispatchEvent(ev);
        return ev.defaultPrevented;
      });
      expect(preventedActive).toBe(true);

      await waitToast(page, 'Run all cancelled after 1 of 2 cells');
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 1)).toEqual([]);

      // ...and must be a true no-op (not consumed) when no batch is active.
      const preventedIdle = await page.evaluate(() => {
        const ev = new KeyboardEvent('keydown', {
          key: 'F5', shiftKey: true, bubbles: true, cancelable: true,
        });
        document.body.dispatchEvent(ev);
        return ev.defaultPrevented;
      });
      expect(preventedIdle).toBe(false);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[ ]');
      mon.expectNone();
    });
  });
}
