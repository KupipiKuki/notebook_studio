// Rollback compatibility: restoring the pristine baseline app (8321e8c) must
// still READ a candidate-written workspace without clearing or rewriting it.
// The baseline fixture served at /baseline.html is the exact 8321e8c bytes
// (verified against the pinned LF SHA-256 at commit time).

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

test.describe('rollback compatibility (baseline reads candidate-written state)', () => {
  test.beforeAll(async () => {
    await h.startHttpServer();
  });

  test('baseline app loads the candidate-saved workspace without clearing it', async ({ page }) => {
    const mon = h.trackErrors(page, 'http');
    await page.goto(h.getAppUrl('http')); // candidate app
    await h.waitForApp(page);

    // Let the CANDIDATE app write the state (synthetic data written by the candidate).
    await h.editCell(page, 1, 'CANDIDATE-WRITTEN-EDIT');
    await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
    const candidateWritten = await h.readStorage(page, 'np_notebook_state');
    expect(candidateWritten).toContain('CANDIDATE-WRITTEN-EDIT');
    expect(candidateWritten).toContain('"schemaVersion":1');

    // Open the pristine baseline app in the SAME context (same storage).
    await page.goto(h.baselineHttpUrl());
    await h.waitForApp(page);

    // Baseline must render the candidate-written workspace, not the starter.
    expect(await h.getCellContent(page, 1)).toBe('CANDIDATE-WRITTEN-EDIT');
    const tabs = await h.tabNames(page);
    expect(tabs).toContain('welcome.nb');
    // Storage must not be cleared or rewritten by the baseline app at load.
    expect(await h.readStorage(page, 'np_notebook_state')).toBe(candidateWritten);
    mon.expectNone();
  });
});
