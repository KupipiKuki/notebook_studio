// Phase 3 P3-D retention matrix (docs/remediation/Notebook_Studio_Phase3_Handoff.md §15).
// Rows S4-20..S4-25 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts, synthetic storage). NB_APP_PATH runs the whole spec against
// the byte-exact P3-C app for the negative control.
//
// Harness instrumentation only (no app hooks): EventTarget listener and
// BroadcastChannel counters are installed before boot; a property hook wraps
// CodeMirror on first read and tracks every editor plus its on/off change
// handlers. 50 cycles are real UI operations.

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];
const CYCLES = 50;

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

function workspace(cells, id = 'nbP3D') {
  return { activeId: id, notebooks: [{ id: id, name: 'phase3d.nb', cells: cells }] };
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

async function openWorkspace(page, appUrl, ws) {
  await h.seedStorage(page, { np_notebook_state: JSON.stringify(ws) });
  await page.goto(appUrl, { timeout: 60000 });
  await h.waitForApp(page);
}

async function addCellBelow(page, lang) {
  await page.locator('.between-cell-adder').first()
    .locator(`.btn-add-mini[data-lang="${lang}"]`).click();
}

async function addAndDeleteCycle(page) {
  const before = await h.cellCount(page);
  await addCellBelow(page, 'javascript');
  await expect(page.locator('.notebook-cell')).toHaveCount(before + 1);
  await page.locator('.notebook-cell').nth(before)
    .locator('.cell-action-btn[data-action="delete"]').click();
  await expect(page.locator('.notebook-cell')).toHaveCount(before);
}

async function runAndWait(page, index) {
  await h.runCell(page, index);
  await expect.poll(() => cellPrompt(page, index).textContent(), { timeout: 60000 })
    .toMatch(/^\[\*\]$|^\[\d+\]$|^\[!\]$/);
  await expect.poll(() => cellPrompt(page, index).textContent(), { timeout: 60000 }).not.toBe('[*]');
}

for (const origin of ORIGINS) {
  test.describe(`phase3d-retention @${origin}`, () => {
    let appUrl;

    test.setTimeout(180000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S4-20: 50 add/delete render cycles retain no CodeMirror instances.
    // ---------------------------------------------------------------
    test('S4-20 N18: 50 render cycles retain no CodeMirror instances', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installRetentionCounters(page);
      await h.installCodeMirrorCounters(page);
      await openWorkspace(page, appUrl, workspace([
        cell('a', 'javascript', "return 'A';"),
      ]));
      const base = await h.retentionSnapshot(page);

      for (let i = 0; i < CYCLES; i++) await addAndDeleteCycle(page);

      const after = await h.retentionSnapshot(page);
      expect(await h.cellCount(page)).toBe(1);
      expect(after.editorDom).toBe(1);
      expect(after.cm.tracked).toBeGreaterThan(0);
      // Only the live editor's wrapper may remain connected, and no detached
      // editor may retain the app's change handler.
      expect(after.cm.connected).toBe(1);
      expect(after.cm.staleHandlers).toBe(0);
      const netBase = base.listeners.globalAdd - base.listeners.globalRemove;
      const netAfter = after.listeners.globalAdd - after.listeners.globalRemove;
      expect(netAfter - netBase).toBeLessThanOrEqual(2);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-21: 50 HTML run/clear cycles keep at most one preview frame and
    // none after clear.
    // ---------------------------------------------------------------
    test('S4-21 N19: 50 preview cycles do not accumulate iframes', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installRetentionCounters(page);
      await openWorkspace(page, appUrl, workspace([
        cell('h', 'html', '<div>preview</div>'),
      ]));

      const frame = cellCard(page, 0).locator('iframe.html-preview-frame');
      for (let i = 0; i < CYCLES; i++) {
        await runAndWait(page, 0);
        await expect(frame).toHaveCount(1);
        await cellCard(page, 0).locator('.cell-action-btn[data-action="clear-output"]').click();
        await expect(frame).toHaveCount(0);
      }
      expect(await cellPrompt(page, 0).textContent()).toBe('[ ]');
      const snap = await h.retentionSnapshot(page);
      expect(snap.cellFrames).toBe(0);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-22: 50 delete/add cycles keep listener registrations bounded.
    // ---------------------------------------------------------------
    test('S4-22 N18: 50 cycles keep listener registrations bounded', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installRetentionCounters(page);
      await h.installCodeMirrorCounters(page);
      await openWorkspace(page, appUrl, workspace([
        cell('a', 'javascript', "return 'A';"),
      ]));
      const base = await h.retentionSnapshot(page);

      for (let i = 0; i < CYCLES; i++) await addAndDeleteCycle(page);

      const after = await h.retentionSnapshot(page);
      const netBase = base.listeners.globalAdd - base.listeners.globalRemove;
      const netAfter = after.listeners.globalAdd - after.listeners.globalRemove;
      expect(netAfter - netBase).toBeLessThanOrEqual(2);
      expect(after.editorDom).toBe(await h.cellCount(page));
      expect(after.cm.connected).toBe(await h.cellCount(page));
      expect(after.cm.staleHandlers).toBe(0);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-23: 50 tab switches/cycles keep one runner frame and one
    // BroadcastChannel (process-lifetime by design; measured, not removed).
    // ---------------------------------------------------------------
    test('S4-23 N18: one runner frame and one BroadcastChannel across cycles', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installRetentionCounters(page);
      await openWorkspace(page, appUrl, twoNotebookWorkspace(
        [cell('a', 'javascript', "return 'A';")],
        [cell('b', 'javascript', "return 'B';")],
      ));

      for (let i = 0; i < CYCLES / 2; i++) {
        await h.switchToTab(page, 1);
        await h.switchToTab(page, 0);
        await addAndDeleteCycle(page);
      }

      const snap = await h.retentionSnapshot(page);
      expect(snap.runnerFrames).toBe(1);
      expect(snap.listeners.bc).toBe(1);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-24: deleting a cell disposes its editor and leaves one live
    // editor that still accepts edits.
    // ---------------------------------------------------------------
    test('S4-24 N18: a deleted cell editor is disposed, not retained', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installRetentionCounters(page);
      await h.installCodeMirrorCounters(page);
      await openWorkspace(page, appUrl, workspace([
        cell('a', 'javascript', "return 'A';"),
        cell('b', 'javascript', "return 'B';"),
      ]));

      await cellCard(page, 1).locator('.cell-action-btn[data-action="delete"]').click();
      expect(await h.cellCount(page)).toBe(1);

      const snap = await h.retentionSnapshot(page);
      expect(snap.editorDom).toBe(1);
      expect(snap.cm.tracked).toBeGreaterThanOrEqual(2);
      // The deleted editors' wrappers are disconnected and their change
      // handlers are detached; only the live editor remains connected.
      expect(snap.cm.connected).toBe(1);
      expect(snap.cm.staleHandlers).toBe(0);
      await h.editCell(page, 0, 'ONE');
      expect(await h.getCellContent(page, 0)).toBe('ONE');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-25: Markdown editing visibility survives rerenders.
    // ---------------------------------------------------------------
    test('S4-25 G3-26: Markdown editor visibility survives rerenders', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('m', 'markdown', '# Hi'),
      ]));

      await runAndWait(page, 0);
      const wrap = cellCard(page, 0).locator('.cell-editor-wrap');
      const view = cellCard(page, 0).locator('.markdown-rendered-view');
      await expect(view).toHaveCount(1);
      await expect(wrap).toHaveCSS('display', 'none');

      await addCellBelow(page, 'javascript');
      await expect(cellCard(page, 0).locator('.markdown-rendered-view')).toHaveCount(1);
      await expect(cellCard(page, 0).locator('.cell-editor-wrap')).toHaveCSS('display', 'none');

      await cellCard(page, 0).locator('.markdown-rendered-view').dblclick();
      await expect(cellCard(page, 0).locator('.cell-editor-wrap')).toHaveCSS('display', 'block');

      await addCellBelow(page, 'javascript');
      await expect(cellCard(page, 0).locator('.cell-editor-wrap')).toHaveCSS('display', 'block');

      await runAndWait(page, 0);
      await expect(cellCard(page, 0).locator('.cell-editor-wrap')).toHaveCSS('display', 'none');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-25b (AUD-P3D-01): a failed Markdown output has no rendered view to
    // double-click, so a rerender must keep the editor visible.
    // ---------------------------------------------------------------
    test('S4-25b G3-26: failed Markdown output keeps the editor visible', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('m', 'markdown', '# failing'),
      ]));

      await page.evaluate(() => { window.DOMPurify = undefined; });
      await runAndWait(page, 0);
      await expect(cellCard(page, 0).locator('.cell-prompt')).toHaveText('[!]');
      await expect(cellCard(page, 0).locator('.markdown-rendered-view')).toHaveCount(0);
      await expect(cellCard(page, 0).locator('.cell-editor-wrap')).toHaveCSS('display', 'block');

      await addCellBelow(page, 'javascript');
      await expect(cellCard(page, 0).locator('.cell-editor-wrap')).toHaveCSS('display', 'block');
      await expect(cellCard(page, 0).locator('.markdown-rendered-view')).toHaveCount(0);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-25c (AUD-P3D-01): an empty Markdown source renders an empty view but
    // must keep the editor visible across a rerender.
    // ---------------------------------------------------------------
    test('S4-25c G3-26: empty Markdown source keeps the editor visible', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('m', 'markdown', ''),
      ]));

      await runAndWait(page, 0);
      await expect(cellCard(page, 0).locator('.cell-prompt')).toHaveText('[1]');
      await expect(cellCard(page, 0).locator('.markdown-rendered-view')).toHaveCount(1);
      await expect(cellCard(page, 0).locator('.cell-editor-wrap')).toHaveCSS('display', 'block');

      await addCellBelow(page, 'javascript');
      await expect(cellCard(page, 0).locator('.markdown-rendered-view')).toHaveCount(1);
      await expect(cellCard(page, 0).locator('.cell-editor-wrap')).toHaveCSS('display', 'block');
      mon.expectNone();
    });
  });
}
