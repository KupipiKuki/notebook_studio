// Phase 3 P3-A determinism matrix (docs/remediation/Notebook_Studio_Phase3_Handoff.md §5).
// Rows S4-01..S4-06 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts, synthetic storage). The NB_APP_PATH override (tests/helpers.js)
// runs this whole spec against the byte-exact pre-P3 app for the required
// negative control.
//
// No app test hooks: the rows observe prompts, output lines, cell counts and
// the documented sandbox-owned `nbVars` object (a P2-B contract, not a Phase 3
// hook). Rows that invalidate a pending run use a release-gated cell plus a
// follow-up cell that sets the sandbox flag and waits for completion, so the
// stale completion is processed first without fixed sleeps. Rows that must
// overlap a run with no follow-up use a 4 s cell, far beyond a click under
// parallel load. No .skip/.only — a blocked environment item is reported as
// blocked.

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

// Time-based slow cell for the rows where the interaction must overlap a run
// that has no external release (same-cell re-run, mid-run rerender, mid-run
// edit). Four seconds keeps the interaction window far beyond a click under
// parallel load while staying inside the 120 s per-test budget.
const SLOW_MS = 4000;

const SLOW = [
  'await new Promise(function(r) { setTimeout(r, ' + SLOW_MS + '); });',
  'nbVars.__p3aRuns = (nbVars.__p3aRuns || 0) + 1;',
  'nbVars.__p3aDone = true;',
  "console.log('SLOW');",
  "return 'SLOW-RESULT';",
].join('\n');

const SLOW_OLD = [
  'await new Promise(function(r) { setTimeout(r, ' + SLOW_MS + '); });',
  'nbVars.__p3aDone = true;',
  "console.log('OLD-LOG');",
  "return 'OLD';",
].join('\n');

// Release-gated slow cell for the rows that invalidate a pending run: it stays
// pending until a follow-up cell sets __p3aRelease, then records completion so
// the follow-up's result is posted strictly after the stale completion. The
// ordering is therefore deterministic without fixed sleeps in the test.
const GATED = [
  'while (!nbVars.__p3aRelease) {',
  '  await new Promise(function(r) { setTimeout(r, 20); });',
  '}',
  'nbVars.__p3aDone = true;',
  "console.log('SLOW');",
  "return 'SLOW-RESULT';",
].join('\n');

/** Follow-up cell: release the gated run, wait for it, then return. */
function release(returnExpr) {
  return [
    'nbVars.__p3aRelease = true;',
    'while (!nbVars.__p3aDone) {',
    '  await new Promise(function(r) { setTimeout(r, 20); });',
    '}',
    'return ' + returnExpr + ';',
  ].join('\n');
}

// Follow-up cell for the same-cell overlap: it returns only after both
// overlapping executions have finished in the sandbox. The port delivers the
// two run results before this cell's result, so the host has processed both
// completions — and therefore any count bump — before the assertion reads it.
const TWO_RUNS_BARRIER = [
  'while ((nbVars.__p3aRuns || 0) < 2) {',
  '  await new Promise(function(r) { setTimeout(r, 20); });',
  '}',
  "return 'BARRIER';",
].join('\n');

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

function workspace(cells, id = 'nbP3A') {
  return { activeId: id, notebooks: [{ id: id, name: 'phase3a.nb', cells: cells }] };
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

/** Click the real run button and wait for the prompt to leave [*]. */
async function runCellAndWait(page, index) {
  const prompt = cellPrompt(page, index);
  await h.runCell(page, index);
  await waitPromptLeaveRunning(prompt);
}

/**
 * Wait until a run that was just clicked is really running ([*]) or already
 * finished ([n]/[!]), then until it is no longer [*]. The first wait avoids a
 * spurious pass from observing the pre-click '[ ]' state.
 */
async function waitPromptLeaveRunning(prompt) {
  await expect.poll(() => prompt.textContent(), { timeout: 60000 })
    .toMatch(/^\[\*\]$|^\[\d+\]$|^\[!\]$/);
  await expect.poll(() => prompt.textContent(), { timeout: 60000 }).not.toBe('[*]');
}

async function openWorkspace(page, appUrl, ws) {
  await h.seedStorage(page, { np_notebook_state: JSON.stringify(ws) });
  await page.goto(appUrl, { timeout: 60000 });
  await h.waitForApp(page);
}

for (const origin of ORIGINS) {
  test.describe(`phase3-determinism @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S4-01 (N06): clicking Run again while the first run is pending
    // leaves exactly the newest generation's output and count.
    // ---------------------------------------------------------------
    test('S4-01 N06: same-cell re-run commits only the newest generation', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('r1', 'javascript', SLOW),
        cell('r2', 'javascript', TWO_RUNS_BARRIER),
      ]));

      const prompt = cellPrompt(page, 0);
      await h.runCell(page, 0);
      await expect.poll(() => prompt.textContent(), { timeout: 60000 }).toBe('[*]');
      // The running button pulses (`animation: pulse`), so Playwright's normal
      // stability wait would defer the click until the first run finished.
      // Force keeps the deliberate same-cell overlap; the app still receives a
      // real click event on the real button.
      await cellCard(page, 0).locator('.cell-run-btn').click({ force: true });

      // The barrier returns only after both executions finished, and its result
      // is posted after both run results, so the count cannot be sampled in the
      // gap between two pre-fix commits.
      await runCellAndWait(page, 1);

      expect(await prompt.textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 0)).toEqual(['SLOW', 'Out: SLOW-RESULT']);
      expect(await cellPrompt(page, 1).textContent()).toBe('[2]');
      expect(await cellOutputLines(page, 1)).toEqual(['Out: BARRIER']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-02 (N06): a structural rerender during a run (the between-cell
    // adder rebuilds every cell) must not lose the committed result.
    // ---------------------------------------------------------------
    test('S4-02 N06: rerender mid-run applies the result to the live cell once', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([cell('r2', 'javascript', SLOW)]));

      const prompt = cellPrompt(page, 0);
      await h.runCell(page, 0);
      await expect.poll(() => prompt.textContent(), { timeout: 60000 }).toBe('[*]');

      await page.locator('.between-cell-adder').first()
        .locator('.btn-add-mini[data-lang="javascript"]')
        .click();
      await waitPromptLeaveRunning(prompt);

      expect(await h.cellCount(page)).toBe(2);
      expect(await prompt.textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 0)).toEqual(['SLOW', 'Out: SLOW-RESULT']);
      expect(await cellOutputLines(page, 1)).toEqual([]);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-03 (N06): a tab switch mid-run discards the pending run; the
    // other notebook never receives its output and switching back shows
    // the settled (not running) state.
    // ---------------------------------------------------------------
    test('S4-03 N06: tab switch mid-run never leaks output across notebooks', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, twoNotebookWorkspace(
        [cell('a1', 'javascript', GATED)],
        [
          cell('b1', 'javascript', "return 'B-UNTOUCHED';"),
          cell('b2', 'javascript', release("'BARRIER'")),
        ],
      ));

      const promptA = cellPrompt(page, 0);
      await h.runCell(page, 0);
      await expect.poll(() => promptA.textContent(), { timeout: 60000 }).toBe('[*]');

      await h.switchToTab(page, 1);

      // The follow-up cell releases the gated nbA run and waits for it, so its
      // own result is posted strictly after the stale completion — the host has
      // processed the stale completion before we switch back. It is the first
      // committed run in this notebook.
      await runCellAndWait(page, 1);
      expect(await cellPrompt(page, 1).textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 1)).toEqual(['Out: BARRIER']);

      // The untouched sibling in nbB has no output from the nbA run.
      expect(await cellPrompt(page, 0).textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 0)).toEqual([]);

      await h.switchToTab(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 0)).toEqual([]);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-04a (N06): deleting a running cell discards its result and does
    // not consume an execution count.
    // ---------------------------------------------------------------
    test('S4-04a N06: deleting the running cell leaks no output or count', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('d1', 'javascript', GATED),
        cell('d2', 'javascript', release("'NEXT'")),
      ]));

      const prompt = cellPrompt(page, 0);
      await h.runCell(page, 0);
      await expect.poll(() => prompt.textContent(), { timeout: 60000 }).toBe('[*]');

      await cellCard(page, 0).locator('.cell-action-btn[data-action="delete"]').click();
      expect(await h.cellCount(page)).toBe(1);

      // The remaining cell releases the deleted run and waits for its flag, so
      // its result is posted after the stale one: the counter assertion is exact.
      await runCellAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 0)).toEqual(['Out: NEXT']);
      expect(await cellCard(page, 0).locator('.cell-output').textContent()).not.toContain('SLOW');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-04b (N06): Clear Output invalidates the in-flight run; a late
    // completion must not repopulate the cleared cell.
    // ---------------------------------------------------------------
    test('S4-04b N06: Clear Output invalidates an in-flight run', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('c1', 'javascript', GATED),
        cell('c2', 'javascript', release("'BARRIER'")),
      ]));

      const prompt = cellPrompt(page, 0);
      await h.runCell(page, 0);
      await expect.poll(() => prompt.textContent(), { timeout: 60000 }).toBe('[*]');

      await cellCard(page, 0).locator('.cell-action-btn[data-action="clear-output"]').click();
      expect(await prompt.textContent()).toBe('[ ]');

      // Ordered after the stale completion: post-fix it is the first commit.
      await runCellAndWait(page, 1);
      expect(await cellPrompt(page, 1).textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 1)).toEqual(['Out: BARRIER']);

      expect(await prompt.textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 0)).toEqual([]);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-05 (N06): editing the source while a run is pending discards the
    // stale result; running the edited cell commits the new result.
    // ---------------------------------------------------------------
    test('S4-05 N06: editing mid-run discards the stale source result', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([cell('e1', 'javascript', SLOW_OLD)]));

      const prompt = cellPrompt(page, 0);
      await h.runCell(page, 0);
      await expect.poll(() => prompt.textContent(), { timeout: 60000 }).toBe('[*]');

      await h.editCell(page, 0, "return 'NEW';");

      // The stale completion settles the prompt without committing: post-fix
      // it becomes [ ]; pre-fix it becomes [1] with the OLD output.
      await expect.poll(() => prompt.textContent(), { timeout: 60000 }).not.toBe('[*]');
      expect(await prompt.textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 0)).toEqual([]);

      await runCellAndWait(page, 0);
      expect(await prompt.textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 0)).toEqual(['Out: NEW']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-06 (N06): the same cell id in two notebooks cannot cross-write or
    // share an execution count when a run is pending across a switch.
    // ---------------------------------------------------------------
    test('S4-06 N06: duplicate ids across notebooks stay scoped to their cell', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, twoNotebookWorkspace(
        [cell('dup', 'javascript', GATED)],
        [cell('dup', 'javascript', release("'B'"))],
      ));

      const promptA = cellPrompt(page, 0);
      await h.runCell(page, 0);
      await expect.poll(() => promptA.textContent(), { timeout: 60000 }).toBe('[*]');

      await h.switchToTab(page, 1);

      // nbB's cell id is also `dup`; the release cell makes the ordering exact.
      await runCellAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 0)).toEqual(['Out: B']);

      await h.switchToTab(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[ ]');
      expect(await cellOutputLines(page, 0)).toEqual([]);

      await runCellAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[2]');
      expect(await cellOutputLines(page, 0)).toEqual(['SLOW', 'Out: SLOW-RESULT']);
      mon.expectNone();
    });
  });
}
