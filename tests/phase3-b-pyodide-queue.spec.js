// Phase 3 P3-B queue matrix (docs/remediation/Notebook_Studio_Phase3_Handoff.md §13).
// Rows S4-07..S4-12 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts, synthetic storage). They use a labeled API-boundary Pyodide
// double (tests/helpers.js installPyodideQueueDouble) that records ordered
// START/END markers and can delay per code tag — the real runtime is not
// downloaded. The cell is still run through the real button and asserted in the
// real DOM. NB_APP_PATH points the whole spec at the byte-exact P3-A app for the
// required negative control. S4-12 is additive coverage for the installer.
//
// No app test hooks. No .skip/.only. The double's log is harness
// instrumentation only; it is read as a completion barrier, not as an app API.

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

function workspace(cells, id = 'nbP3B') {
  return { activeId: id, notebooks: [{ id: id, name: 'phase3b.nb', cells: cells }] };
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

/** Click Run and wait until that prompt has left [*]. */
async function runCellAndWait(page, index) {
  const prompt = cellPrompt(page, index);
  await h.runCell(page, index);
  await expect.poll(() => prompt.textContent(), { timeout: 60000 })
    .toMatch(/^\[\*\]$|^\[\d+\]$|^\[!\]$/);
  await expect.poll(() => prompt.textContent(), { timeout: 60000 }).not.toBe('[*]');
}

/** Wait until every START has a matching END in the double log. */
async function waitForRuns(page, count) {
  await expect.poll(async () => {
    const log = await h.pyQueueLog(page);
    const starts = log.filter((e) => e.ev === 'START').length;
    const ends = log.filter((e) => e.ev === 'END').length;
    return starts >= count && ends >= count;
  }, { timeout: 60000 }).toBe(true);
}

for (const origin of ORIGINS) {
  test.describe(`phase3b-pyodide-queue @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S4-07: two Python cells started back-to-back are serialized; each
    // cell receives only its own stdout and Out line.
    // ---------------------------------------------------------------
    test('S4-07 N06: concurrent Python runs are serialized and never cross-route output', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideQueueDouble(page, {
        runs: [
          { match: 'A-STDOUT', tag: 'A', delay: 3000, stdout: 'A-STDOUT', result: 'A-RESULT' },
          { match: 'B-STDOUT', tag: 'B', delay: 150, stdout: 'B-STDOUT', result: 'B-RESULT' },
        ],
      });
      await openWorkspace(page, appUrl, workspace([
        cell('pa', 'python', "print('A-STDOUT')\nreturn 'A-RESULT'"),
        cell('pb', 'python', "print('B-STDOUT')\nreturn 'B-RESULT'"),
      ]));

      // Start A, wait until it really owns the run slot, then start B while A is
      // still pending. Waiting for the first [*] settles the prompt layout, and
      // "B is no longer [ ]" proves the click registered without requiring B to
      // still be pending when the poll samples (it may already have committed).
      // The two runs still overlap (A is delayed 3 s).
      await h.runCell(page, 0);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');
      await h.runCell(page, 1);
      const clickAt = await page.evaluate(() => Date.now());
      await expect.poll(() => cellPrompt(page, 1).textContent(), { timeout: 60000 }).not.toBe('[ ]');
      await waitForRuns(page, 2);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).not.toBe('[*]');
      await expect.poll(() => cellPrompt(page, 1).textContent(), { timeout: 60000 }).not.toBe('[*]');

      const log = await h.pyQueueLog(page);
      const endA = log.find((e) => e.ev === 'END' && e.tag === 'A');
      expect(endA).toBeTruthy();
      // The second click must have happened while A was still pending; with a
      // 3 s A this is the causal overlap the negative control depends on.
      expect(clickAt).toBeLessThan(endA.t);

      const runOrder = log.filter((e) => e.ev === 'START' || e.ev === 'END')
        .map((e) => e.ev + ' ' + e.tag);
      expect(runOrder).toEqual(['START A', 'END A', 'START B', 'END B']);

      expect(await cellOutputLines(page, 0)).toEqual(['A-STDOUT', 'Out: A-RESULT']);
      expect(await cellOutputLines(page, 1)).toEqual(['B-STDOUT', 'Out: B-RESULT']);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[2]');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-08: an inspector refresh during a run cannot seize the run sink;
    // the run's output stays pure and the inspector still refreshes.
    // ---------------------------------------------------------------
    test('S4-08 N06: inspector refresh during a run never writes into the run output', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const inspectedVar = { name: 'inspected', lang: 'python', type: 'int', preview: '7' };
      await h.installPyodideQueueDouble(page, {
        runs: [
          { match: 'WARM', tag: 'WARM', delay: 0, result: 'WARM' },
          { match: 'RUN-STDOUT', tag: 'RUN', delay: 3000, stdout: 'RUN-STDOUT', result: 'RUN-RESULT' },
        ],
        snapshots: [
          { name: 'open', delay: 0, vars: [inspectedVar] },
          { name: 'manual', delay: 200, stdout: 'INSPECT-STDOUT', vars: [inspectedVar] },
          { name: 'auto', delay: 0, vars: [inspectedVar] },
        ],
      });
      await openWorkspace(page, appUrl, workspace([
        cell('pw', 'python', "return 'WARM'"),
        cell('pr', 'python', "print('RUN-STDOUT')\nreturn 'RUN-RESULT'"),
      ]));

      // Load the engine first so the inspector has a Python instance to query.
      await runCellAndWait(page, 0);
      await page.click('#btnToggleVarInspector');
      await expect(page.locator('#varInspectorDrawer')).toHaveClass(/open/);

      // Start the slow run, then request an inspector refresh while it owns the
      // sink. Under the queue the snapshot runs after the run; pre-P3-B it runs
      // concurrently and its stdout lands in the run's cell.
      await h.runCell(page, 1);
      await page.click('#btnRefreshVars');
      const refreshAt = await page.evaluate(() => Date.now());
      await expect.poll(() => cellPrompt(page, 1).textContent(), { timeout: 60000 }).not.toBe('[*]');

      // Prove the refresh really executed: the open snapshot, this manual
      // refresh, and the post-commit auto refresh are three completions. A lost
      // click would leave only two and fail here, so the "no marker in the
      // output" assertion cannot be vacuously true.
      await expect.poll(async () => {
        const log = await h.pyQueueLog(page);
        return log.filter((e) => e.ev === 'INTROSPECT_END').length >= 3;
      }, { timeout: 60000 }).toBe(true);

      const log = await h.pyQueueLog(page);
      const endRun = log.find((e) => e.ev === 'END' && e.tag === 'RUN');
      expect(endRun).toBeTruthy();
      // The refresh click must precede the run end by more than the snapshot's
      // 200 ms emission delay, so the marker would land inside the run's sink
      // window on the pre-P3-B app (audit AUD-P3B-01).
      expect(refreshAt + 250).toBeLessThan(endRun.t);

      expect(await cellOutputLines(page, 1)).toEqual(['RUN-STDOUT', 'Out: RUN-RESULT']);
      expect((await cellOutputLines(page, 1)).join('\n')).not.toContain('INSPECT-STDOUT');
      await expect(page.locator('#varInspectorBody')).toContainText('inspected');
      expect(await page.locator('#varInspectorBody .var-item-name').allTextContents()).toEqual(['inspected']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-09: the shared __main__ namespace is ordered — a later cell sees
    // the earlier cell's assignment because runs are serialized.
    // ---------------------------------------------------------------
    test('S4-09 N06: serialized runs preserve shared-namespace ordering', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideQueueDouble(page, {
        runs: [
          { match: 'x = 41', tag: 'A', delay: 3000, set: 'x', value: 41 },
          { match: 'x + 1', tag: 'B', delay: 0, throwIfMissing: 'x', stdout: '42' },
        ],
      });
      await openWorkspace(page, appUrl, workspace([
        cell('sa', 'python', 'x = 41'),
        cell('sb', 'python', 'print(x + 1)'),
      ]));

      await h.runCell(page, 0);
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).toBe('[*]');
      await h.runCell(page, 1);
      const clickAt = await page.evaluate(() => Date.now());
      await expect.poll(() => cellPrompt(page, 1).textContent(), { timeout: 60000 }).not.toBe('[ ]');
      await waitForRuns(page, 2);
      await expect.poll(() => cellPrompt(page, 1).textContent(), { timeout: 60000 }).not.toBe('[*]');

      const log = await h.pyQueueLog(page);
      const endA = log.find((e) => e.ev === 'END' && e.tag === 'A');
      expect(endA).toBeTruthy();
      // B's click must have happened while A was pending; otherwise the pre-fix
      // control could run sequentially and pass.
      expect(clickAt).toBeLessThan(endA.t);

      const runOrder = log.filter((e) => e.ev === 'START' || e.ev === 'END')
        .map((e) => e.ev + ' ' + e.tag);
      expect(runOrder).toEqual(['START A', 'END A', 'START B', 'END B']);
      expect(await cellOutputLines(page, 1)).toEqual(['42']);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellPrompt(page, 1).textContent()).toBe('[2]');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-10: a loader failure leaves no sink; the next run renders only
    // its own output (regression lock; may be pre-green).
    // ---------------------------------------------------------------
    test('S4-10 N06: loader failure leaves no stale sink for the next run', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideQueueDouble(page, {
        failFirstLoad: true,
        failMessage: 'PY-LOAD-FAILED (double)',
        runs: [
          { match: 'AFTER-LOAD', tag: 'RUN', delay: 0, stdout: 'AFTER-LOAD', result: 'OK' },
        ],
      });
      await openWorkspace(page, appUrl, workspace([
        cell('lf', 'python', "print('AFTER-LOAD')\nreturn 'OK'"),
      ]));

      await runCellAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[!]');
      const failedOutput = (await cellOutputLines(page, 0)).join('\n');
      expect(failedOutput).toContain('PY-LOAD-FAILED (double)');
      expect(failedOutput).not.toContain('AFTER-LOAD');

      await runCellAndWait(page, 0);
      expect(await cellPrompt(page, 0).textContent()).toBe('[1]');
      expect(await cellOutputLines(page, 0)).toEqual(['AFTER-LOAD', 'Out: OK']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-11: only the newest inspector refresh may render; an older
    // snapshot that resolves later cannot overwrite it.
    // ---------------------------------------------------------------
    test('S4-11 N06: newest inspector snapshot wins', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const v = (name) => ({ name: name, lang: 'python', type: 'int', preview: '1' });
      await h.installPyodideQueueDouble(page, {
        runs: [
          { match: 'WARM', tag: 'WARM', delay: 0, result: 'WARM' },
        ],
        snapshots: [
          { name: 'open', delay: 0, vars: [v('warmvar')] },
          { name: 'old', delay: 900, vars: [v('OLDVAR')] },
          { name: 'new', delay: 50, vars: [v('NEWVAR')] },
          { name: 'barrier', delay: 10, vars: [v('BARRIERVAR')] },
        ],
      });
      await openWorkspace(page, appUrl, workspace([
        cell('iw', 'python', "return 'WARM'"),
      ]));

      await runCellAndWait(page, 0);
      await page.click('#btnToggleVarInspector');
      await expect(page.locator('#varInspectorDrawer')).toHaveClass(/open/);

      // Record every render of the inspector body. The observer callback runs
      // after the app's synchronous innerHTML rebuild, so each entry is a
      // settled body text; renders are matched to snapshot completions by time.
      await page.evaluate(() => {
        const body = document.getElementById('varInspectorBody');
        window.__inspectorRenders = [];
        const mo = new MutationObserver(function() {
          window.__inspectorRenders.push({ t: Date.now(), text: body.textContent });
        });
        mo.observe(body, { childList: true, subtree: true });
      });

      // Three refreshes back-to-back: older resolves last pre-P3-B and would
      // overwrite the newer rows; the last one is the completion barrier.
      await page.click('#btnRefreshVars');
      await page.click('#btnRefreshVars');
      await page.click('#btnRefreshVars');

      await expect.poll(async () => {
        const log = await h.pyQueueLog(page);
        return ['old', 'new', 'barrier']
          .every((tag) => log.some((e) => e.ev === 'INTROSPECT_END' && e.tag === tag));
      }, { timeout: 60000 }).toBe(true);

      // The first body render at or after the last snapshot completion is the
      // causally final one. No fixed sleep: the completion timestamps and the
      // observer log provide the ordering.
      let finalRender = null;
      await expect.poll(async () => {
        const log = await h.pyQueueLog(page);
        const ends = log.filter((e) => e.ev === 'INTROSPECT_END').map((e) => e.t);
        const lastEnd = ends.length ? Math.max.apply(null, ends) : 0;
        const renders = await page.evaluate(() => window.__inspectorRenders || []);
        const post = renders.filter((r) => r.t >= lastEnd);
        finalRender = post.length ? post[0].text : null;
        return finalRender !== null;
      }, { timeout: 60000 }).toBe(true);

      expect(finalRender).toContain('BARRIERVAR');
      expect(finalRender).not.toContain('OLDVAR');

      // The sequence guard must drop the older snapshots entirely: with the
      // queue alone they would still render transiently before the barrier.
      const allRenders = await page.evaluate(() => window.__inspectorRenders || []);
      expect(allRenders.some((r) => r.text.indexOf('OLDVAR') !== -1)).toBe(false);
      expect(allRenders.some((r) => r.text.indexOf('NEWVAR') !== -1)).toBe(false);

      // Exact rendered row set (the addendum's "row count exact").
      const names = await page.locator('#varInspectorBody .var-item-name').allTextContents();
      expect(names).toEqual(['BARRIERVAR']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S4-12 (additive): the micropip installer shares the queue; a package
    // load cannot interleave with a running cell.
    // ---------------------------------------------------------------
    test('S4-12 N06: package install shares the Pyodide queue', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.installPyodideQueueDouble(page, {
        runs: [
          { match: 'INSTALL-RUN', tag: 'A', delay: 3000, stdout: 'INSTALL-RUN', result: 'R' },
        ],
      });
      await openWorkspace(page, appUrl, workspace([
        cell('ir', 'python', "print('INSTALL-RUN')\nreturn 'R'"),
      ]));

      await h.runCell(page, 0);
      await page.fill('#pkgInstallInput', 'numpy');
      await page.click('#btnInstallPkg');
      const installAt = await page.evaluate(() => Date.now());
      await expect.poll(() => cellPrompt(page, 0).textContent(), { timeout: 60000 }).not.toBe('[*]');

      const log = await h.pyQueueLog(page);
      const endA = log.find((e) => e.ev === 'END' && e.tag === 'A');
      expect(endA).toBeTruthy();
      // The install was clicked while the run was pending (3 s window); without
      // that overlap the pre-fix install could serialize by accident.
      expect(installAt).toBeLessThan(endA.t);

      const seq = log
        .filter((e) => e.ev === 'START' || e.ev === 'END' || e.ev === 'loadPackage' || e.ev === 'install')
        .map((e) => (e.ev === 'loadPackage' || e.ev === 'install') ? e.ev : e.ev + ' ' + e.tag);
      expect(seq).toEqual(['START A', 'END A', 'loadPackage', 'install']);
      expect(await cellOutputLines(page, 0)).toEqual(['INSTALL-RUN', 'Out: R']);
      await expect(page.locator('#toastMessage')).toContainText('Package installed');
      mon.expectNone();
    });
  });
}
