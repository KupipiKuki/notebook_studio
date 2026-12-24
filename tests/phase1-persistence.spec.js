// Phase 1 persistence/close/switch/recovery/native-save regression matrix.
// Matrix IDs refer to docs/Notebook_Studio_Phase1_Coder_Handoff.md §7.

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

for (const origin of ORIGINS) {
  test.describe(`phase1-persistence @${origin}`, () => {
    let appUrl;

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // -------------------------------------------------------------------
    // N05: exports must read live editor content (N1-01..N1-04, N1-06, N1-07)
    // -------------------------------------------------------------------
    test('N1-01 Export JSON contains the live edited text', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'FRESH-EDIT-JSON');
      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      });
      expect(dl.name).toBe('alpha.json');
      const parsed = JSON.parse(dl.bytes);
      expect(parsed.cells[1].content).toBe('FRESH-EDIT-JSON');
      expect(dl.bytes.includes('// alpha js')).toBe(false);
      mon.expectNone();
    });

    test('N1-02 Export Markdown contains the live edited text inside the fence', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'FRESH-EDIT-MD');
      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportMarkdown');
      });
      expect(dl.name).toBe('alpha.md');
      expect(dl.bytes).toContain('# alpha.nb');
      expect(dl.bytes).toContain('```javascript\nFRESH-EDIT-MD\n```');
      expect(dl.bytes.includes('const a = 1')).toBe(false);
      mon.expectNone();
    });

    test('N1-03 Export HTML escapes and contains the live edited text', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'FRESH <b>EDIT</b>-HTML');
      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportHtml');
      });
      expect(dl.name).toBe('alpha-export.html');
      expect(dl.bytes).toContain('FRESH &lt;b&gt;EDIT&lt;/b&gt;-HTML');
      expect(dl.bytes.includes('<b>EDIT</b>')).toBe(false);
      expect(dl.bytes.includes('const a = 1')).toBe(false);
      mon.expectNone();
    });

    test('N1-04 Export Jupyter joins source to the live edited text', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'FRESH-EDIT-JPY');
      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportIpynb');
      });
      expect(dl.name).toBe('alpha.ipynb');
      const parsed = JSON.parse(dl.bytes);
      expect(parsed.cells[1].source.join('')).toBe('FRESH-EDIT-JPY');
      expect(parsed.cells[0].cell_type).toBe('markdown');
      expect(dl.bytes.includes('const a = 1')).toBe(false);
      mon.expectNone();
    });

    test('N1-06 exports are per-notebook with no cross-tab contamination', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);

      // Edit tab B (beta), switch back to A (alpha), edit A.
      await h.switchToTab(page, 1);
      await h.editCell(page, 0, 'BETA-EDIT');
      await h.switchToTab(page, 0);
      await h.editCell(page, 1, 'ALPHA-EDIT');

      const dlA = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      });
      expect(dlA.name).toBe('alpha.json');
      const parsedA = JSON.parse(dlA.bytes);
      expect(parsedA.cells[1].content).toBe('ALPHA-EDIT');
      expect(parsedA.name).toBe('alpha.nb');

      await h.switchToTab(page, 1);
      const dlB = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      });
      expect(dlB.name).toBe('beta.json');
      const parsedB = JSON.parse(dlB.bytes);
      expect(parsedB.cells[0].content).toBe('BETA-EDIT');
      expect(parsedB.name).toBe('beta.nb');
      expect(dlB.bytes.includes('ALPHA-EDIT')).toBe(false);
      expect(dlA.bytes.includes('BETA-EDIT')).toBe(false);
      mon.expectNone();
    });

    test('N1-07 repeated exports of the same snapshot are byte-identical', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'FRESH-EDIT-SAME');
      const first = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      });
      const second = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      });
      expect(second.bytes).toBe(first.bytes);
      expect(second.name).toBe(first.name);
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // N05 + P01: toolbar Save fallback download (N1-05)
    // -------------------------------------------------------------------
    test('N1-05 toolbar Save fallback writes the edited .nb with the same name', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // API-boundary double (labeled): remove the File System Access API so the
      // real fallback path runs; allowed per the Phase 1 picker/denial rules.
      await h.installNoPicker(page);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'FRESH-SAVE-TEXT');
      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnSaveNotebook');
      });
      expect(dl.name).toBe('solo.nb');
      const parsed = JSON.parse(dl.bytes);
      expect(parsed.cells[1].content).toBe('FRESH-SAVE-TEXT');
      const toast = await h.readToast(page);
      expect(toast).toContain('downloaded');
      expect(toast.includes('directly to disk')).toBe(false);
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // N11: honest persistence + autosave (N1-08, N1-09, N1-10)
    // -------------------------------------------------------------------
    test('N1-08 autosave persists edits past the debounce and survives reload', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'AUTOSAVED-TEXT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      expect(await h.readStatus(page)).toBe('Saved to browser');
      const stored = await h.readStorage(page, 'np_notebook_state');
      expect(stored).toContain('AUTOSAVED-TEXT');
      await page.reload();
      await h.waitForApp(page);
      expect(await h.getCellContent(page, 1)).toBe('AUTOSAVED-TEXT');
      mon.expectNone();
    });

    test('N1-09 pagehide flush persists edits made right before reload', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'FLUSHED-TEXT');
      await page.reload(); // reload happens before the autosave debounce fires
      await h.waitForApp(page);
      const stored = await h.readStorage(page, 'np_notebook_state');
      expect(stored).toContain('FLUSHED-TEXT');
      expect(await h.getCellContent(page, 1)).toBe('FLUSHED-TEXT');
      mon.expectNone();
    });

    test('N1-10 quota failure keeps dirty status, payload and export path intact', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const seeded = JSON.stringify(h.soloWorkspace());
      // Seed FIRST, then install the API-boundary double (labeled): localStorage
      // quota denial for the state key. Init scripts run in add order.
      await h.seedStorage(page, { np_notebook_state: seeded });
      await h.installQuotaDouble(page);
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'QUOTA-EDIT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      expect(await h.readStatus(page)).toBe('Unsaved changes');
      expect(await h.errorCount(page)).toBeGreaterThan(0);
      const toast = await h.readToast(page);
      expect(toast.toLowerCase()).toContain('save failed');
      // Previous stored payload untouched.
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(seeded);
      // Export still works from the live editor.
      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnExportMenu');
        await page.click('#exportJson');
      });
      expect(JSON.parse(dl.bytes).cells[1].content).toBe('QUOTA-EDIT');
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // N11: corrupt-storage recovery (N1-11..N1-14)
    // -------------------------------------------------------------------
    test('N1-11 corrupt state enters recovery, preserves raw, survives reload', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const corrupt = '{corrupt-notebook-data-not-json';
      await h.seedStorage(page, { np_notebook_state: corrupt });
      await page.goto(appUrl);
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toContain('Recovery mode');
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(corrupt);
      const envelopeRaw = await h.readStorage(page, 'np_notebook_state_recovery');
      expect(envelopeRaw).not.toBeNull();
      const envelope = JSON.parse(envelopeRaw);
      expect(envelope.raw).toBe(corrupt);
      expect(envelope.reason).toBe('parse_error');
      expect(envelope.capturedAt).toBeTruthy();
      expect(await h.tabCount(page)).toBeGreaterThanOrEqual(1);
      await page.reload();
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toContain('Recovery mode');
      const envelope2 = JSON.parse(await h.readStorage(page, 'np_notebook_state_recovery'));
      expect(envelope2.raw).toBe(corrupt);
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(corrupt);
      mon.expectNone();
    });

    test('N1-12 recovery backup download equals raw; discard clears and resumes saving', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const corrupt = '{"notebooks": [truncated';
      await h.seedStorage(page, { np_notebook_state: corrupt });
      await page.goto(appUrl);
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toContain('Recovery mode');

      // Download the exact preserved raw bytes.
      const dl = await h.captureDownload(page, async () => {
        await h.runPaletteCommand(page, 'download recovery');
      });
      expect(dl.name.startsWith('notebook-studio-storage-recovery-')).toBe(true);
      expect(dl.bytes).toBe(corrupt);

      // Discard with explicit confirmation.
      const dialogs = h.armDialog(page, 'accept');
      await h.runPaletteCommand(page, 'discard');
      expect(dialogs.length).toBe(1);
      expect(dialogs[0]).toContain('Discard');
      await page.waitForTimeout(200);
      const stateNow = await h.readStorage(page, 'np_notebook_state');
      expect(stateNow).not.toBeNull();
      const parsedState = JSON.parse(stateNow);
      expect(Array.isArray(parsedState.notebooks)).toBe(true);
      expect(parsedState.notebooks.length).toBeGreaterThanOrEqual(1);
      expect(await h.readStorage(page, 'np_notebook_state_recovery')).toBeNull();
      expect(await h.readStatus(page)).toBe('Saved to browser');

      // Normal saving continues and survives reload.
      await h.editCell(page, 0, 'AFTER-DISCARD-EDIT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      expect(await h.readStatus(page)).toBe('Saved to browser');
      await page.reload();
      await h.waitForApp(page);
      expect(await h.getCellContent(page, 0)).toBe('AFTER-DISCARD-EDIT');
      mon.expectNone();
    });

    test('N1-13 partially invalid state repairs, preserves raw, keeps saving', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const payload = JSON.stringify({
        activeId: 'ok1',
        notebooks: [
          { id: 'ok1', name: 'good.nb', cells: [{ id: 'g1', type: 'code', language: 'javascript', content: 'GOOD-CONTENT', executionCount: null }] },
          { id: 'bad1', name: 'bad.nb', cells: 'not-an-array' },
          { id: 'mix1', name: 'mixed.nb', cells: [42, { id: 'm1', type: 'code', language: 'javascript', content: 'MIXED-CONTENT', executionCount: null }] },
        ],
      });
      await h.seedStorage(page, { np_notebook_state: payload });
      await page.goto(appUrl);
      await h.waitForApp(page);
      // The valid notebooks load; the invalid notebook and cell are dropped.
      expect(await h.tabCount(page)).toBe(2);
      const names = await h.tabNames(page);
      expect(names).toContain('good.nb');
      expect(names).toContain('mixed.nb');
      expect(names).not.toContain('bad.nb');
      // raw preserved in the recovery key, no full recovery mode.
      const envelope = JSON.parse(await h.readStorage(page, 'np_notebook_state_recovery'));
      expect(envelope.raw).toBe(payload);
      expect(envelope.reason).toBe('repaired');
      expect(await h.readStatus(page)).not.toContain('Recovery mode');
      expect(await h.errorCount(page)).toBeGreaterThan(0);
      // Normal saving continues.
      await h.editCell(page, 0, 'REPAIRED-EDIT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      expect(await h.readStatus(page)).toBe('Saved to browser');
      expect(await h.readStorage(page, 'np_notebook_state')).toContain('REPAIRED-EDIT');
      mon.expectNone();
    });

    test('N1-14 legacy payload without schemaVersion loads unchanged', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      expect(await h.tabCount(page)).toBe(2);
      expect(await h.activeTabName(page)).toBe('alpha.nb');
      expect(await h.getCellContent(page, 0)).toBe('# Alpha\n\nAlpha doc.');
      expect(await h.getCellContent(page, 1)).toBe('// alpha js\nconst a = 1;');
      await h.switchToTab(page, 1);
      expect(await h.getCellContent(page, 0)).toBe('# beta py\nprint("hi")');
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // N04: close and switch behavior (N1-15..N1-18)
    // -------------------------------------------------------------------
    test('N1-15 close dirty active notebook — cancel keeps everything', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const seededPayload = JSON.stringify(h.fixtureWorkspace());
      await h.seedStorage(page, { np_notebook_state: seededPayload });
      await page.goto(appUrl);
      await h.waitForApp(page);
      // Capture the stored payload BEFORE the edit: the invariant baseline for
      // the unchanged assertions (same notebooks, active selection, cell ids),
      // and the raw bytes for the in-task cancel-no-write pin below.
      const beforeRaw = await h.readStorage(page, 'np_notebook_state');
      const before = JSON.parse(beforeRaw);
      // Deterministic dirty edit + close: set the real CodeMirror value (fires
      // the real change handler, so stateDirty is set synchronously) and click
      // the real tab close button in the SAME task, with the dialog handler
      // armed first. The 650 ms autosave can no longer race the prompt.
      const dialogs = h.armDialog(page, 'dismiss');
      const storedAtCancel = await page.evaluate(() => {
        const cm = document.querySelectorAll('.notebook-cell')[1].querySelector('.CodeMirror').CodeMirror;
        cm.setValue('KEPT-EDIT');
        document.querySelectorAll('.tab-item')[0].querySelector('.tab-close').click();
        // In-task pin (auditor follow-up 1 / QA I3-1): read np_notebook_state
        // synchronously at the cancel instant — the cancel branch performs no
        // storage write at all, before any later autosave can run.
        return localStorage.getItem('np_notebook_state');
      });
      expect(dialogs.length).toBe(1);
      expect(dialogs[0]).toContain('unsaved changes');
      expect(storedAtCancel).toBe(beforeRaw);
      // Cancel: the notebook, its edit, the active selection and the notebook
      // structure are unchanged. The pending autosave then persists the KEPT
      // edit (the editors were never rebuilt), so wait for it to settle to
      // make the storage assertions deterministic.
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      expect(await h.tabCount(page)).toBe(2);
      expect(await h.activeTabName(page)).toBe('alpha.nb');
      expect(await h.getCellContent(page, 1)).toBe('KEPT-EDIT');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.activeId).toBe(before.activeId);
      expect(stored.notebooks).toHaveLength(before.notebooks.length);
      expect(stored.notebooks.map((n) => n.name)).toEqual(before.notebooks.map((n) => n.name));
      expect(stored.notebooks[0].cells.map((c) => c.id)).toEqual(before.notebooks[0].cells.map((c) => c.id));
      expect(stored.notebooks[0].cells[1].content).toBe('KEPT-EDIT');
      expect(stored.notebooks[1].cells[0].content).toBe('# beta py\nprint("hi")');
      mon.expectNone();
    });

    test('N1-16 close dirty active notebook — accept removes it and persists', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      // Deterministic dirty edit + close in one task (see N1-15): the real
      // change handler marks the state dirty synchronously, then the real tab
      // close button runs the real close handler with the dialog armed.
      const dialogs = h.armDialog(page, 'accept');
      await page.evaluate(() => {
        const cm = document.querySelectorAll('.notebook-cell')[1].querySelector('.CodeMirror').CodeMirror;
        cm.setValue('DISCARDED-EDIT');
        document.querySelectorAll('.tab-item')[0].querySelector('.tab-close').click();
      });
      expect(dialogs.length).toBe(1);
      await page.waitForTimeout(150);
      expect(await h.tabCount(page)).toBe(1);
      expect(await h.activeTabName(page)).toBe('beta.nb');
      expect(await h.getCellContent(page, 0)).toBe('# beta py\nprint("hi")');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks).toHaveLength(1);
      expect(stored.notebooks[0].name).toBe('beta.nb');
      expect(stored.notebooks[0].cells[0].content).toBe('# beta py\nprint("hi")');
      mon.expectNone();
    });

    test('N1-17 close inactive notebook — no prompt, active edits retained', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'ACTIVE-KEPT-EDIT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS); // settle autosave; the active edit is saved
      await h.editCell(page, 1, 'ACTIVE-KEPT-EDIT-2');
      const dialogs = h.armDialog(page, 'accept'); // would accept if wrongly prompted
      await h.closeTab(page, 1); // close inactive beta
      await page.waitForTimeout(150);
      expect(dialogs.length).toBe(0);
      expect(await h.tabCount(page)).toBe(1);
      expect(await h.activeTabName(page)).toBe('alpha.nb');
      expect(await h.getCellContent(page, 1)).toBe('ACTIVE-KEPT-EDIT-2');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks).toHaveLength(1);
      expect(stored.notebooks[0].cells[1].content).toBe('ACTIVE-KEPT-EDIT-2');
      mon.expectNone();
    });

    test('N1-18 edits in both tabs persist across switching and reload', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 0, 'ALPHA-TAB-EDIT');
      await h.switchToTab(page, 1);
      await h.editCell(page, 0, 'BETA-TAB-EDIT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      await page.reload();
      await h.waitForApp(page);
      expect(await h.activeTabName(page)).toBe('beta.nb');
      expect(await h.getCellContent(page, 0)).toBe('BETA-TAB-EDIT');
      await h.switchToTab(page, 0);
      expect(await h.getCellContent(page, 0)).toBe('ALPHA-TAB-EDIT');
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // FAIL-1 regression (QA/QC iteration 1): structural DOM rebuilds must
    // not discard unsynced live editor text. Handoff §6.A: "Structural
    // operations that rebuild DOM must sync first." Each test types into a
    // cell with real keyboard input, performs one structural operation via
    // the real UI, and asserts the edited text survives both the immediate
    // rebuild and the debounced autosave into np_notebook_state.
    // -------------------------------------------------------------------
    test('FAIL-1 edit + add cell below — edited text survives the rebuild and autosave', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'KEPT-TEXT-ADD');

      // Add a cell below the edited cell (the adder under cell 1 inserts at index 2).
      await page.locator('.between-cell-adder').nth(1).locator('.btn-add-mini[data-lang="python"]').click();
      await page.waitForTimeout(250);
      expect(await h.cellCount(page)).toBe(3);
      expect(await h.cellLanguage(page, 2)).toBe('python');
      expect(await h.getCellContent(page, 1)).toBe('KEPT-TEXT-ADD');

      // Honest state after the autosave debounce.
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks[0].cells).toHaveLength(3);
      expect(stored.notebooks[0].cells[1].content).toBe('KEPT-TEXT-ADD');
      mon.expectNone();
    });

    test('FAIL-1 edit + delete another cell — edited text survives the rebuild and autosave', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'KEPT-TEXT-DEL');

      // Delete a DIFFERENT cell (cell 0), rebuilding the DOM.
      await page.locator('.notebook-cell').nth(0).locator('.cell-action-btn[data-action="delete"]').click();
      await page.waitForTimeout(250);
      expect(await h.cellCount(page)).toBe(1);
      expect(await h.getCellContent(page, 0)).toBe('KEPT-TEXT-DEL');

      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks[0].cells).toHaveLength(1);
      expect(stored.notebooks[0].cells[0].content).toBe('KEPT-TEXT-DEL');
      mon.expectNone();
    });

    test('FAIL-1 edit + toolbar quick-add — edited text survives the rebuild and autosave', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'KEPT-TEXT-QUICK');

      // Toolbar quick-add appends a new cell and rebuilds every editor.
      await page.click('.quick-add-btn[data-lang="python"]');
      await page.waitForTimeout(250);
      expect(await h.cellCount(page)).toBe(3);
      expect(await h.getCellContent(page, 1)).toBe('KEPT-TEXT-QUICK');

      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks[0].cells).toHaveLength(3);
      expect(stored.notebooks[0].cells[1].content).toBe('KEPT-TEXT-QUICK');
      mon.expectNone();
    });

    test('FAIL-1 edit + incoming Studio Bus transfer — edited text survives the rebuild and autosave', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'KEPT-TEXT-BUS');

      // Real receive path: write a message into the real transfer queue, then
      // let the app's own window-focus handler consume it (no app mocks).
      await page.evaluate(() => {
        localStorage.setItem('gemini_studio_transfer_queue_v1', JSON.stringify([{
          id: 'tx-reg-1',
          targetApp: 'notebook',
          title: 'incoming.txt',
          language: 'javascript',
          content: '// INCOMING-TRANSFER-CELL',
          timestamp: Date.now(),
        }]));
        window.dispatchEvent(new Event('focus'));
      });
      await page.waitForFunction(() => document.querySelectorAll('.notebook-cell').length >= 3, null, { timeout: 5000 });
      expect(await h.cellCount(page)).toBe(3);
      expect(await h.getCellContent(page, 1)).toBe('KEPT-TEXT-BUS');
      expect(await h.getCellContent(page, 2)).toBe('// INCOMING-TRANSFER-CELL');

      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks[0].cells).toHaveLength(3);
      expect(stored.notebooks[0].cells[1].content).toBe('KEPT-TEXT-BUS');
      expect(stored.notebooks[0].cells[2].content).toBe('// INCOMING-TRANSFER-CELL');
      mon.expectNone();
    });

    test('FAIL-1 edit + new notebook tab — edited text survives the rebuild, tab switch and autosave', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);

      // Deterministic dirty edit: set the real CodeMirror value (fires the
      // real change handler, so stateDirty is set synchronously) and click
      // the real #btnAddTab button in the SAME task — the 650 ms autosave
      // cannot fire between the edit and the rebuild it must survive.
      await page.evaluate(() => {
        const cm = document.querySelectorAll('.notebook-cell')[1].querySelector('.CodeMirror').CodeMirror;
        cm.setValue('KEPT-TEXT-NEWTAB');
        document.getElementById('btnAddTab').click();
      });

      // The new tab was added and became active (renderCells rebuilt the DOM).
      expect(await h.tabCount(page)).toBe(3);
      await h.switchToTab(page, 0); // back to alpha
      expect(await h.getCellContent(page, 1)).toBe('KEPT-TEXT-NEWTAB');

      // Honest state after the autosave debounce.
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks).toHaveLength(3);
      expect(stored.notebooks[0].cells[1].content).toBe('KEPT-TEXT-NEWTAB');
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // FAIL-9 coverage (QA/QC iteration 1): the two implemented §6.C recovery
    // requirements that had no automated coverage.
    // -------------------------------------------------------------------
    test('FAIL-9 unsupported future schemaVersion enters recovery, preserves raw, reload re-enters', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const unsupported = JSON.stringify({
        schemaVersion: 2,
        activeId: 'nbA',
        notebooks: [
          { id: 'nbA', name: 'alpha.nb', cells: [{ id: 'cA1', type: 'code', language: 'javascript', content: 'FUTURE-SCHEMA-CONTENT', executionCount: null }] },
        ],
      });
      await h.seedStorage(page, { np_notebook_state: unsupported });
      await page.goto(appUrl);
      await h.waitForApp(page);
      // Recovery mode with the documented reason; np_notebook_state untouched.
      expect(await h.readStatus(page)).toContain('Recovery mode');
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(unsupported);
      const envelope = JSON.parse(await h.readStorage(page, 'np_notebook_state_recovery'));
      expect(envelope.raw).toBe(unsupported);
      expect(envelope.reason).toBe('unsupported_schema');
      expect(envelope.capturedAt).toBeTruthy();
      // A fresh starter workspace is loaded, not the future-schema content.
      expect(await h.getCellContent(page, 0)).not.toContain('FUTURE-SCHEMA-CONTENT');

      // Reload re-enters recovery with the exact raw payload still intact.
      await page.reload();
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toContain('Recovery mode');
      const envelope2 = JSON.parse(await h.readStorage(page, 'np_notebook_state_recovery'));
      expect(envelope2.raw).toBe(unsupported);
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(unsupported);
      mon.expectNone();
    });

    test('FAIL-9 recovery-key write denied — raw kept in memory, honest toast, exact backup download', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const corrupt = '{recovery-denied-corrupt';
      await h.seedStorage(page, { np_notebook_state: corrupt });
      // API-boundary double (labeled): writes to np_notebook_state_recovery
      // are denied (quota). np_notebook_state stays writable.
      await h.installRecoveryQuotaDouble(page);
      await page.goto(appUrl);
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toContain('Recovery mode');
      // np_notebook_state unchanged; the recovery key could NOT be written.
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(corrupt);
      expect(await h.readStorage(page, 'np_notebook_state_recovery')).toBeNull();
      // The toast honestly says the backup could not be stored.
      const toast = await h.readToast(page);
      expect(toast).toContain('Recovery mode');
      expect(toast.toLowerCase()).toContain('could not be written');
      expect(await h.errorCount(page)).toBeGreaterThan(0);
      // The in-memory raw is still downloadable, byte-exactly.
      const dl = await h.captureDownload(page, async () => {
        await h.runPaletteCommand(page, 'download recovery');
      });
      expect(dl.name.startsWith('notebook-studio-storage-recovery-')).toBe(true);
      expect(dl.bytes).toBe(corrupt);
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // AUD-1 regression (G1 auditor rejection, reason 1): in recovery mode the
    // three DOM-rebuilding paths (tab switch / close-inactive-tab / Load
    // Polyglot Demo) must still sync live editor text into the model even
    // though storage writes are forbidden. Each test seeds unparseable
    // np_notebook_state so the app enters recovery mode, makes a real edit,
    // performs the structural action through the real UI, and asserts the
    // exact edited text survives while np_notebook_state stays byte-identical
    // to the corrupt raw and the recovery envelope is untouched.
    // -------------------------------------------------------------------
    const AUD_CORRUPT = '{aud1-corrupt-not-json';

    /** Assert recovery truthfulness after the structural action: no storage
     *  write ever happened and the recovery envelope is still intact. */
    async function expectRecoveryIntact(page, corrupt, mon) {
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(corrupt);
      const envRaw = await h.readStorage(page, 'np_notebook_state_recovery');
      expect(envRaw).not.toBeNull();
      const env = JSON.parse(envRaw);
      expect(env.type).toBe('notebook-studio-storage-recovery');
      expect(env.schemaVersion).toBe(1);
      expect(env.raw).toBe(corrupt);
      expect(env.reason).toBe('parse_error');
      expect(env.capturedAt).toBeTruthy();
      expect(await h.readStatus(page)).toContain('Recovery mode');
      mon.expectNone();
    }

    test('AUD-1 recovery: edit + tab switch + switch back keeps the edit, storage untouched', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: AUD_CORRUPT });
      await page.goto(appUrl);
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toContain('Recovery mode');

      // Recovery mode boots a fresh one-tab starter workspace; add a second
      // tab through the real #btnAddTab path (it becomes active).
      await page.click('#btnAddTab');
      await page.waitForTimeout(250);
      expect(await h.tabCount(page)).toBe(2);

      // Real keyboard edit on tab 0, then the structural switch through the
      // real tab UI: out to tab 1 and back to tab 0.
      await h.switchToTab(page, 0);
      await h.editCell(page, 1, 'AUD-EDIT-SWITCH');
      await h.switchToTab(page, 1);
      await h.switchToTab(page, 0);
      expect(await h.tabCount(page)).toBe(2);
      expect(await h.getCellContent(page, 1)).toBe('AUD-EDIT-SWITCH');

      await expectRecoveryIntact(page, AUD_CORRUPT, mon);
    });

    test('AUD-1 recovery: edit + close inactive tab keeps the active edit, storage untouched', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: AUD_CORRUPT });
      await page.goto(appUrl);
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toContain('Recovery mode');

      // Second tab (becomes active), then back to tab 0 for the edit.
      await page.click('#btnAddTab');
      await page.waitForTimeout(250);
      expect(await h.tabCount(page)).toBe(2);
      await h.switchToTab(page, 0);
      await h.editCell(page, 1, 'AUD-EDIT-CLOSE');

      // Close the INACTIVE tab 1: no close prompt (the target is not active),
      // and the active tab's unsynced edit must survive the renderCells
      // rebuild that follows the removal.
      const dialogs = h.armDialog(page, 'accept');
      await h.closeTab(page, 1);
      await page.waitForTimeout(250);
      expect(dialogs.length).toBe(0);
      expect(await h.tabCount(page)).toBe(1);
      expect(await h.activeTabName(page)).toBe('welcome.nb');
      expect(await h.getCellContent(page, 1)).toBe('AUD-EDIT-CLOSE');

      await expectRecoveryIntact(page, AUD_CORRUPT, mon);
    });

    test('AUD-1 recovery: edit + Load Polyglot Demo keeps the edit, storage untouched', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: AUD_CORRUPT });
      await page.goto(appUrl);
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toContain('Recovery mode');

      // Real keyboard edit on tab 0, then load the demo through the real
      // toolbar button (#btnLoadExamples → loadStarterNotebook), which pushes
      // a new notebook, switches to it and rebuilds every editor.
      await h.editCell(page, 1, 'AUD-EDIT-DEMO');
      await page.click('#btnLoadExamples');
      await page.waitForTimeout(300);
      expect(await h.tabCount(page)).toBe(2);
      expect(await h.activeTabName(page)).toBe('welcome-demo.nb');

      // Switch back to the edited tab.
      await h.switchToTab(page, 0);
      expect(await h.getCellContent(page, 1)).toBe('AUD-EDIT-DEMO');

      await expectRecoveryIntact(page, AUD_CORRUPT, mon);
    });

    // -------------------------------------------------------------------
    // FAIL-4 (QA/QC iteration 1): plain toolbar Save / Ctrl+S download
    // fallback must also persist the browser state — and stay honest when
    // that write fails.
    // -------------------------------------------------------------------
    test('FAIL-4 plain Save fallback persists browser state and downloads the captured snapshot', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // API-boundary double (labeled): remove the File System Access API so
      // the real download-fallback path runs.
      await h.installNoPicker(page);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'PLAIN-SAVE-PERSISTED');
      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnSaveNotebook');
      });
      // Download bytes remain the captured snapshot (unchanged semantics).
      expect(dl.name).toBe('solo.nb');
      expect(JSON.parse(dl.bytes).cells[1].content).toBe('PLAIN-SAVE-PERSISTED');
      // The Save action itself now writes np_notebook_state.
      expect(await h.readStatus(page)).toBe('Saved to browser');
      expect(await h.readStorage(page, 'np_notebook_state')).toContain('PLAIN-SAVE-PERSISTED');
      mon.expectNone();
    });

    test('FAIL-4 plain Save fallback with a failing browser write stays honest', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const seeded = JSON.stringify(h.soloWorkspace());
      await h.seedStorage(page, { np_notebook_state: seeded });
      // API-boundary doubles (labeled): quota denial for np_notebook_state,
      // plus removal of the File System Access API for the fallback path.
      await h.installQuotaDouble(page);
      await h.installNoPicker(page);
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'PLAIN-SAVE-QUOTA');
      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnSaveNotebook');
      });
      // The download still carries the captured snapshot with the live edit.
      expect(dl.name).toBe('solo.nb');
      expect(JSON.parse(dl.bytes).cells[1].content).toBe('PLAIN-SAVE-QUOTA');
      // Honest failure: dirty state kept, actionable error, no false claim,
      // previously stored payload untouched.
      expect(await h.readStatus(page)).toBe('Unsaved changes');
      expect(await h.errorCount(page)).toBeGreaterThan(0);
      const toast = await h.readToast(page);
      expect(toast.toLowerCase()).toContain('browser save failed');
      expect(toast.includes('directly to disk')).toBe(false);
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(seeded);
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // D001: native save races (N1-27..N1-29), with labeled picker doubles
    // -------------------------------------------------------------------
    test.describe('native save races', () => {
      test('N1-27 Save As pending, switch tab, finish — handle binds to original notebook', async ({ page }) => {
        const mon = h.trackErrors(page, origin);
        // API-boundary double (labeled): File System Access save picker + writable.
        await h.installSaveDouble(page);
        await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
        await page.goto(appUrl);
        await h.waitForApp(page);
        await h.holdNativeClose(page);
        await h.runPaletteCommand(page, 'save notebook as');
        await page.waitForFunction(() => window.__nbTest.closeCalled === true, null, { timeout: 5000 });
        // Switch tabs while the disk write is pending.
        await h.switchToTab(page, 1);
        await h.releaseNativeClose(page);
        await page.waitForTimeout(300);
        // The write contains the original alpha snapshot.
        const chunk0 = await page.evaluate(() => window.__nbTest.writableChunks[0]);
        expect(chunk0).toBeTruthy();
        expect(chunk0).toContain('// alpha js');
        expect(chunk0.includes('# beta py')).toBe(false);
        // The captured notebook got the chosen name; the new active one is untouched.
        const names = await h.tabNames(page);
        expect(names).toContain('chosen.nb');
        expect(names).toContain('beta.nb');
        expect(await h.activeTabName(page)).toBe('beta.nb');
        const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
        expect(stored.notebooks.find((n) => n.id === 'nbA').name).toBe('chosen.nb');
        expect(stored.notebooks.find((n) => n.id === 'nbB').name).toBe('beta.nb');
        // A later Ctrl+S on the original notebook reuses the handle (no second picker).
        await h.switchToTab(page, 0);
        await page.keyboard.press('Control+s');
        await page.waitForTimeout(400);
        expect(await page.evaluate(() => window.__nbTest.pickerCalls)).toBe(1);
        expect(await page.evaluate(() => window.__nbTest.writableChunks.length)).toBe(2);
        mon.expectNone();
      });

      test('N1-28 edit during pending write — browser status stays honest', async ({ page }) => {
        const mon = h.trackErrors(page, origin);
        // API-boundary double (labeled): File System Access save picker + writable.
        await h.installSaveDouble(page);
        await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
        await page.goto(appUrl);
        await h.waitForApp(page);
        await h.holdNativeClose(page);
        await h.runPaletteCommand(page, 'save notebook as');
        await page.waitForFunction(() => window.__nbTest.closeCalled === true, null, { timeout: 5000 });
        // Edit while the write is pending.
        await h.editCell(page, 1, 'NEWER-EDIT-DURING-WRITE');
        expect(await h.readStatus(page)).toBe('Unsaved changes');
        await h.releaseNativeClose(page);
        await page.waitForTimeout(300);
        // Disk holds the older snapshot; browser holds the newer text.
        const chunk0 = await page.evaluate(() => window.__nbTest.writableChunks[0]);
        expect(chunk0.includes('NEWER-EDIT-DURING-WRITE')).toBe(false);
        expect(await h.readStorage(page, 'np_notebook_state')).toContain('NEWER-EDIT-DURING-WRITE');
        expect(await h.readStatus(page)).toBe('Saved to browser');
        const toast = await h.readToast(page);
        expect(toast).toContain('newer edits');
        mon.expectNone();
      });

      test('N1-29a picker AbortError — silent cancel, no download, no state change', async ({ page }) => {
        const mon = h.trackErrors(page, origin);
        // API-boundary double (labeled): picker throws AbortError.
        await h.installSaveDouble(page);
        await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.soloWorkspace()) });
        await page.goto(appUrl);
        await h.waitForApp(page);
        const before = await h.readStorage(page, 'np_notebook_state');
        const downloads = h.trackDownloads(page);
        await page.evaluate(() => { window.__nbTest.mode = 'cancel'; });
        await h.runPaletteCommand(page, 'save notebook as');
        await page.waitForTimeout(500);
        expect(await page.evaluate(() => window.__nbTest.pickerCalls)).toBe(1);
        expect(downloads).toHaveLength(0);
        expect(await h.readStorage(page, 'np_notebook_state')).toBe(before);
        const toast = await h.readToast(page);
        expect(toast.includes('directly to disk')).toBe(false);
        expect(toast.includes('downloaded')).toBe(false);
        mon.expectNone();
      });

      test('N1-29b write failure after tab switch — fallback uses captured snapshot', async ({ page }) => {
        const mon = h.trackErrors(page, origin);
        // API-boundary double (labeled): writable.close() fails after the switch.
        await h.installSaveDouble(page);
        await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
        await page.goto(appUrl);
        await h.waitForApp(page);
        await page.evaluate(() => { window.__nbTest.mode = 'fail'; });
        const downloads = h.trackDownloads(page);
        await h.runPaletteCommand(page, 'save notebook as');
        await page.waitForFunction(() => window.__nbTest.closeCalled === true, null, { timeout: 5000 });
        // Switch tabs, then let the write fail.
        await h.switchToTab(page, 1);
        await page.waitForTimeout(800);
        expect(downloads).toHaveLength(1);
        const dl = downloads[0];
        expect(dl.suggestedFilename()).toBe('alpha.nb');
        const bytes = await h.readDownloadBytes(dl);
        const parsed = JSON.parse(bytes);
        expect(parsed.name).toBe('alpha.nb');
        expect(parsed.cells[1].content).toBe('// alpha js\nconst a = 1;');
        expect(bytes.includes('# beta py')).toBe(false);
        // The failing save must not have renamed the original notebook.
        const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
        expect(stored.notebooks.find((n) => n.id === 'nbA').name).toBe('alpha.nb');
        mon.expectNone();
      });
    });

    // -------------------------------------------------------------------
    // N1-30 regression smoke
    // -------------------------------------------------------------------
    test('N1-30 regression smoke: run/render/structure/palette/theme/transfer', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const solo = h.soloWorkspace();
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(solo),
        // Seed a pending studio-bus transfer for the receive path (file:// has no
        // cross-page BroadcastChannel guarantee; HTTP covers the live-bus path).
        gemini_studio_transfer_queue_v1: JSON.stringify([{
          id: 'tx-smoke-1',
          targetApp: 'notebook',
          title: 'transferred.txt',
          language: 'javascript',
          content: '// TRANSFERRED-CELL-CONTENT',
          timestamp: Date.now(),
        }]),
      });
      await page.goto(appUrl);
      await h.waitForApp(page);

      // Incoming transfer appended a cell and scrolled it into view.
      await page.waitForFunction(() => document.querySelectorAll('.notebook-cell').length >= 3, null, { timeout: 5000 });
      expect(await h.cellCount(page)).toBe(3);
      expect(await h.getCellContent(page, 2)).toBe('// TRANSFERRED-CELL-CONTENT');

      // Run a JavaScript cell.
      await h.runCell(page, 1);
      await page.waitForTimeout(400);
      const out1 = await page.locator('.notebook-cell').nth(1).locator('.cell-output').textContent();
      expect(out1).toContain('2');

      // Render a Markdown cell.
      await h.runCell(page, 0);
      await page.waitForTimeout(250);
      await expect(page.locator('.notebook-cell').nth(0).locator('.markdown-rendered-view h1')).toHaveText('Solo');

      // Add a cell between cells.
      await page.locator('.between-cell-adder').first().locator('.btn-add-mini[data-lang="python"]').click();
      await page.waitForTimeout(200);
      expect(await h.cellCount(page)).toBe(4);
      expect(await h.cellLanguage(page, 1)).toBe('python');

      // Move the new cell down.
      await page.locator('.notebook-cell').nth(1).locator('.cell-action-btn[data-action="move-down"]').click();
      await page.waitForTimeout(200);
      expect(await h.cellLanguage(page, 1)).toBe('javascript');
      expect(await h.cellLanguage(page, 2)).toBe('python');

      // Delete a cell.
      await page.locator('.notebook-cell').nth(2).locator('.cell-action-btn[data-action="delete"]').click();
      await page.waitForTimeout(200);
      expect(await h.cellCount(page)).toBe(3);

      // Command palette: toggle theme via palette.
      const themeBefore = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      await h.runPaletteCommand(page, 'theme');
      await page.waitForTimeout(150);
      const themeAfter = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
      expect(themeAfter).not.toBe(themeBefore);
      expect(await h.readStorage(page, 'np_theme')).toBe(themeAfter);

      // Layout width toggle persists.
      await page.click('#btnToggleWidth');
      await page.waitForTimeout(150);
      expect(await h.readStorage(page, 'np_layout_width')).toBe('centered');

      // Storage keys unchanged (no output persistence, no new np_ keys).
      const keys = await h.storageKeys(page);
      const npKeys = keys.filter((k) => k.startsWith('np_'));
      expect(npKeys.sort()).toEqual(['np_layout_width', 'np_notebook_state', 'np_theme']);
      mon.expectNone();
    });

    // -------------------------------------------------------------------
    // Phase 1 follow-up batch (auditor AUD1 §6 + user-approved F1):
    // per-notebook unsaved-to-file tracking. A notebook with session changes
    // that were never saved to a .nb file prompts on close — active OR
    // inactive — regardless of the global browser-save flag. The flag is
    // persisted additively in the workspace payload (`unsavedNotebookIds`),
    // survives reload, and is cleared only by a delivered notebook save.
    // -------------------------------------------------------------------
    test('N1-31a close an edited tab AFTER the autosave settled — prompt once, dismiss keeps everything', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'LATE-CLOSE-EDIT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      // The autosave settled: the global browser-save flag is clean...
      expect(await h.readStatus(page)).toBe('Saved to browser');
      // ...but the per-notebook unsaved-to-file flag still forces the prompt.
      const dialogs = h.armDialog(page, 'dismiss');
      await h.closeTab(page, 0);
      await page.waitForTimeout(150);
      expect(dialogs.length).toBe(1);
      expect(dialogs[0]).toContain('unsaved changes');
      expect(dialogs[0]).toContain('not saved to a file');
      expect(dialogs[0]).toContain('browser storage');
      // Dismiss keeps the notebook, the edit, the active selection and storage.
      expect(await h.tabCount(page)).toBe(2);
      expect(await h.activeTabName(page)).toBe('alpha.nb');
      expect(await h.getCellContent(page, 1)).toBe('LATE-CLOSE-EDIT');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks).toHaveLength(2);
      expect(stored.activeId).toBe('nbA');
      expect(stored.notebooks[0].cells[1].content).toBe('LATE-CLOSE-EDIT');
      expect(stored.unsavedNotebookIds).toEqual(['nbA']);
      mon.expectNone();
    });

    test('N1-31b close an edited tab AFTER the autosave settled — accept removes it and updates storage', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'LATE-CLOSE-GONE');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      expect(await h.readStatus(page)).toBe('Saved to browser');
      const dialogs = h.armDialog(page, 'accept');
      await h.closeTab(page, 0);
      await page.waitForTimeout(150);
      expect(dialogs.length).toBe(1);
      expect(await h.tabCount(page)).toBe(1);
      expect(await h.activeTabName(page)).toBe('beta.nb');
      expect(await h.getCellContent(page, 0)).toBe('# beta py\nprint("hi")');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks).toHaveLength(1);
      expect(stored.notebooks[0].name).toBe('beta.nb');
      // The removed id was dropped from the persisted flag set.
      expect(stored.unsavedNotebookIds).toEqual([]);
      mon.expectNone();
    });

    test('N1-32 explicit toolbar Save after the autosave delivers the edit and clears the close flag', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // API-boundary double (labeled): remove the File System Access API so
      // the toolbar Save exercises the real download-fallback path.
      await h.installNoPicker(page);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'SAVED-TO-FILE-EDIT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      expect(await h.readStatus(page)).toBe('Saved to browser');
      const dl = await h.captureDownload(page, async () => {
        await page.click('#btnSaveNotebook');
      });
      expect(dl.name).toBe('alpha.nb');
      expect(JSON.parse(dl.bytes).cells[1].content).toBe('SAVED-TO-FILE-EDIT');
      // The delivered .nb save cleared the flag and persisted the cleared set.
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.unsavedNotebookIds).toEqual([]);
      // Closing the saved notebook afterwards does NOT prompt.
      const dialogs = h.armDialog(page, 'accept');
      await h.closeTab(page, 0);
      await page.waitForTimeout(150);
      expect(dialogs.length).toBe(0);
      expect(await h.tabCount(page)).toBe(1);
      expect(await h.activeTabName(page)).toBe('beta.nb');
      mon.expectNone();
    });

    test('N1-33 close an edited INACTIVE notebook — prompt once, dismiss keeps both, accept removes A', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.editCell(page, 1, 'INACTIVE-CLOSE-EDIT'); // edit alpha
      await h.switchToTab(page, 1); // make beta active
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS); // autosave settles; the flag stays on alpha
      expect(await h.readStatus(page)).toBe('Saved to browser');
      // One dialog handler with a mutable action (no double-handling).
      let dialogAction = 'dismiss';
      const dialogs = [];
      page.on('dialog', async (d) => {
        dialogs.push(d.message());
        if (dialogAction === 'accept') await d.accept();
        else await d.dismiss();
      });
      // Close INACTIVE alpha: the per-notebook flag forces the prompt.
      await h.closeTab(page, 0);
      await page.waitForTimeout(150);
      expect(dialogs.length).toBe(1);
      expect(dialogs[0]).toContain('unsaved changes');
      // Dismiss keeps both notebooks and the edit.
      expect(await h.tabCount(page)).toBe(2);
      expect(await h.activeTabName(page)).toBe('beta.nb');
      // Accept removes A; B's content is intact.
      dialogAction = 'accept';
      await h.closeTab(page, 0);
      await page.waitForTimeout(150);
      expect(dialogs.length).toBe(2);
      expect(await h.tabCount(page)).toBe(1);
      expect(await h.activeTabName(page)).toBe('beta.nb');
      expect(await h.getCellContent(page, 0)).toBe('# beta py\nprint("hi")');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks).toHaveLength(1);
      expect(stored.notebooks[0].name).toBe('beta.nb');
      expect(stored.unsavedNotebookIds).toEqual([]);
      mon.expectNone();
    });

    test('N1-34 the unsaved-to-file flag survives reload; a legacy payload without it loads clean', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // The seeded payload is legacy: it has no unsavedNotebookIds field.
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      // Legacy payload loads clean: both tabs render.
      expect(await h.tabCount(page)).toBe(2);
      expect(await h.activeTabName(page)).toBe('alpha.nb');
      await h.editCell(page, 1, 'RELOAD-FLAG-EDIT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      // The autosaved payload now carries the additive field.
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.unsavedNotebookIds).toEqual(['nbA']);
      await page.reload();
      await h.waitForApp(page);
      expect(await h.readStatus(page)).toBe('Saved to browser'); // global flag is clean after reload
      // ...but the persisted per-notebook flag still forces the close prompt.
      const dialogs = h.armDialog(page, 'dismiss');
      await h.closeTab(page, 0);
      await page.waitForTimeout(150);
      expect(dialogs.length).toBe(1);
      expect(dialogs[0]).toContain('unsaved changes');
      expect(await h.tabCount(page)).toBe(2);
      expect(await h.getCellContent(page, 1)).toBe('RELOAD-FLAG-EDIT');
      mon.expectNone();
    });

    test('N1-35 editor-read failure during the autosave degrades to the honest nothing-saved state', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const seeded = JSON.stringify(h.soloWorkspace());
      await h.seedStorage(page, { np_notebook_state: seeded });
      await page.goto(appUrl);
      await h.waitForApp(page);
      // A real edit through the real editor first.
      await h.editCell(page, 1, 'REAL-EDIT-BEFORE-FAIL');
      // Patch the reachable editor instance the app holds: getValue throws.
      await page.evaluate(() => {
        const cm = document.querySelectorAll('.notebook-cell')[1].querySelector('.CodeMirror').CodeMirror;
        cm.getValue = function() { throw new Error('editor read failed (test)'); };
      });
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS); // let the autosave fire
      // Honest degraded state: dirty, storage untouched, actionable toast and log.
      expect(await h.readStatus(page)).toBe('Unsaved changes');
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(seeded); // byte-identical
      const toast = await h.readToast(page);
      expect(toast).toContain('nothing was saved');
      expect(toast.toLowerCase()).toContain('could not be read');
      expect(toast.toLowerCase().includes('save failed')).toBe(false);
      expect(await h.errorCount(page)).toBeGreaterThan(0);
      mon.expectNone(); // no pageerror: the failure was caught, not propagated
      // Restore getValue and verify the next autosave recovers.
      await page.evaluate(() => {
        const cm = document.querySelectorAll('.notebook-cell')[1].querySelector('.CodeMirror').CodeMirror;
        delete cm.getValue;
      });
      await h.editCell(page, 1, 'AFTER-RESTORE-EDIT');
      await page.waitForTimeout(h.AUTOSAVE_WAIT_MS);
      expect(await h.readStatus(page)).toBe('Saved to browser');
      expect(await h.readStorage(page, 'np_notebook_state')).toContain('AFTER-RESTORE-EDIT');
      mon.expectNone();
    });

    test('N1-36 a repaired envelope is downloadable byte-exactly via the palette', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // Seed a payload that repairs: the second notebook is invalid and dropped.
      const payload = JSON.stringify({
        activeId: 'ok1',
        notebooks: [
          { id: 'ok1', name: 'good.nb', cells: [{ id: 'g1', type: 'code', language: 'javascript', content: 'GOOD-CONTENT', executionCount: null }] },
          { id: 'bad1', name: 'bad.nb', cells: 'not-an-array' },
        ],
      });
      await h.seedStorage(page, { np_notebook_state: payload });
      await page.goto(appUrl);
      await h.waitForApp(page);
      // Repaired, not full recovery mode.
      expect(await h.readStatus(page)).not.toContain('Recovery mode');
      expect(await h.tabCount(page)).toBe(1);
      const envelope = JSON.parse(await h.readStorage(page, 'np_notebook_state_recovery'));
      expect(envelope.type).toBe('notebook-studio-storage-recovery');
      expect(envelope.raw).toBe(payload);
      expect(envelope.reason).toBe('repaired');
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(payload); // unchanged
      // The palette offers the preserved-backup download; bytes are exact.
      const dl = await h.captureDownload(page, async () => {
        await h.runPaletteCommand(page, 'download preserved');
      });
      expect(dl.name.startsWith('notebook-studio-storage-recovery-')).toBe(true);
      expect(dl.bytes).toBe(payload);
      mon.expectNone();
    });

    test('N1-37 Clear preserved storage backup overwrites the stored payload and the clear is durable', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const payload = JSON.stringify({
        activeId: 'ok1',
        notebooks: [
          { id: 'ok1', name: 'good.nb', cells: [{ id: 'g1', type: 'code', language: 'javascript', content: 'GOOD-CONTENT', executionCount: null }] },
          { id: 'bad1', name: 'bad.nb', cells: 'not-an-array' },
        ],
      });
      await h.seedStorage(page, { np_notebook_state: payload });
      await page.goto(appUrl);
      await h.waitForApp(page);
      expect(await h.readStorage(page, 'np_notebook_state_recovery')).not.toBeNull();
      const dialogs = h.armDialog(page, 'accept');
      await h.runPaletteCommand(page, 'clear preserved');
      await page.waitForTimeout(200);
      expect(dialogs.length).toBe(1);
      expect(dialogs[0]).toContain('Remove the preserved storage backup');
      expect(dialogs[0]).toContain('saved OVER the stored browser payload');
      expect(dialogs[0]).toContain('original raw will be discarded');
      // Overwrite: the repaired workspace was saved over np_notebook_state
      // (invalid notebook gone) and the envelope was removed afterwards.
      expect(await h.readStorage(page, 'np_notebook_state_recovery')).toBeNull();
      const overwritten = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(overwritten.notebooks).toHaveLength(1);
      expect(overwritten.notebooks[0].name).toBe('good.nb');
      expect(overwritten.notebooks.some((n) => n.id === 'bad1')).toBe(false);
      expect(overwritten.notebooks[0].cells[0].content).toBe('GOOD-CONTENT');
      expect(overwritten.unsavedNotebookIds).toEqual([]);
      // The palette no longer offers the (now dead) command.
      await page.keyboard.press('F1');
      await page.waitForSelector('#commandPaletteModal.show');
      await page.fill('#cmdPaletteInput', 'preserved');
      await page.waitForTimeout(120);
      expect(await page.locator('#cmdPaletteList .cmd-item').allTextContents()).toHaveLength(0);
      await page.keyboard.press('Escape');
      // Durability: on reload the payload no longer repairs, so the repair log
      // does not re-create the envelope and the commands stay absent.
      await page.reload();
      await h.waitForApp(page);
      expect(await h.readStorage(page, 'np_notebook_state_recovery')).toBeNull();
      expect(await h.errorCount(page)).toBe(0); // no repair log entry, envelope not re-created
      expect(await h.getCellContent(page, 0)).toBe('GOOD-CONTENT');
      await page.keyboard.press('F1');
      await page.waitForSelector('#commandPaletteModal.show');
      await page.fill('#cmdPaletteInput', 'preserved');
      await page.waitForTimeout(120);
      expect(await page.locator('#cmdPaletteList .cmd-item').allTextContents()).toHaveLength(0);
      await page.keyboard.press('Escape');
      mon.expectNone();
    });

    test('N1-38 close during a pending Save As — no resurrection, no stale handle, truthful toast', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // API-boundary double (labeled): File System Access save picker + writable
      // with a hold on writable.close() so the disk write stays pending.
      await h.installSaveDouble(page);
      await h.seedStorage(page, { np_notebook_state: JSON.stringify(h.fixtureWorkspace()) });
      await page.goto(appUrl);
      await h.waitForApp(page);
      await h.holdNativeClose(page);
      await h.runPaletteCommand(page, 'save notebook as');
      await page.waitForFunction(() => window.__nbTest.closeCalled === true, null, { timeout: 5000 });
      // Close the ACTIVE notebook while the write is pending (never edited → no prompt).
      const dialogs = h.armDialog(page, 'accept');
      await h.closeTab(page, 0);
      await page.waitForTimeout(150);
      expect(dialogs.length).toBe(0);
      expect(await h.tabCount(page)).toBe(1);
      // Release the write.
      await h.releaseNativeClose(page);
      await page.waitForTimeout(400);
      // The notebook is not resurrected; storage holds only the remaining one.
      expect(await h.tabCount(page)).toBe(1);
      expect(await h.tabNames(page)).toEqual(['beta.nb']);
      expect(await h.activeTabName(page)).toBe('beta.nb');
      const stored = JSON.parse(await h.readStorage(page, 'np_notebook_state'));
      expect(stored.notebooks).toHaveLength(1);
      expect(stored.notebooks[0].name).toBe('beta.nb');
      expect(stored.unsavedNotebookIds).toEqual([]);
      // The disk write still happened and is reported truthfully.
      const chunk0 = await page.evaluate(() => window.__nbTest.writableChunks[0]);
      expect(chunk0).toContain('// alpha js');
      const toast = await h.readToast(page);
      expect(toast).toContain('Saved directly to disk: chosen.nb');
      mon.expectNone();
    });

    test('N1-40 clear preserved backup with a failing browser write — envelope kept, honest failure', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // Same repairable payload shape as N1-36/N1-37: one good notebook plus
      // one invalid notebook that is dropped (repaired) on load.
      const payload = JSON.stringify({
        activeId: 'ok1',
        notebooks: [
          { id: 'ok1', name: 'good.nb', cells: [{ id: 'g1', type: 'code', language: 'javascript', content: 'GOOD-CONTENT', executionCount: null }] },
          { id: 'bad1', name: 'bad.nb', cells: 'not-an-array' },
        ],
      });
      // Order matters (as in FAIL-4): seed FIRST, then install the
      // API-boundary double (labeled): localStorage quota denial for
      // np_notebook_state. The recovery key stays writable.
      await h.seedStorage(page, { np_notebook_state: payload });
      await h.installQuotaDouble(page);
      await page.goto(appUrl);
      await h.waitForApp(page);
      // The envelope was preserved (its key is writable) and the state raw
      // equals the seeded bytes.
      const envelope = JSON.parse(await h.readStorage(page, 'np_notebook_state_recovery'));
      expect(envelope.raw).toBe(payload);
      expect(envelope.reason).toBe('repaired');
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(payload);
      // Accept the explicit confirm; the overwrite save fails (quota).
      const dialogs = h.armDialog(page, 'accept');
      await h.runPaletteCommand(page, 'clear preserved');
      await page.waitForTimeout(200);
      expect(dialogs.length).toBe(1);
      // The envelope is KEPT (not durable-removed without a successful save).
      const envelope2 = JSON.parse(await h.readStorage(page, 'np_notebook_state_recovery'));
      expect(envelope2.raw).toBe(payload);
      // The stored payload is byte-identical to the seeded raw.
      expect(await h.readStorage(page, 'np_notebook_state')).toBe(payload);
      // Honest degraded state: dirty status, app error, truthful final toast.
      expect(await h.readStatus(page)).toBe('Unsaved changes');
      expect(await h.errorCount(page)).toBeGreaterThan(0);
      const toast = await h.readToast(page);
      expect(toast).toContain('Could not overwrite browser storage');
      expect(toast).toContain('preserved backup kept');
      // The preserved-backup commands are still offered.
      await page.keyboard.press('F1');
      await page.waitForSelector('#commandPaletteModal.show');
      await page.fill('#cmdPaletteInput', 'preserved');
      await page.waitForTimeout(120);
      expect((await page.locator('#cmdPaletteList .cmd-item').allTextContents()).length).toBeGreaterThanOrEqual(1);
      await page.keyboard.press('Escape');
      mon.expectNone();
    });
  });
}
