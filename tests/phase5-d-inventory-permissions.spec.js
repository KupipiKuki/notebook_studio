// Phase 5 P5-D inventory, denied-permissions and Mermaid decision
// (docs/remediation/Notebook_Studio_Phase5_Handoff.md §8).
// S6-17 and S6-20 run on file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts). S6-18 combines a runtime denied-clipboard row with
// origin-independent source/document guards. NB_APP_PATH points runtime rows
// and source guards at a prior-batch control; docs guards read the repository.
//
// No app test hooks; no .skip/.only; no fixed sleeps.

import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const appPath = h.APP_PATH;

function read(rel) {
  return fs.readFileSync(path.resolve(repo, rel), 'utf8');
}

function cell(id, language, content) {
  return {
    id,
    type: language === 'markdown' ? 'markdown' : 'code',
    language,
    content,
    executionCount: null,
  };
}

function workspace(cells, id = 'nbP5D', name = 'phase5d.nb') {
  return { activeId: id, notebooks: [{ id, name, cells }] };
}

async function openWorkspace(page, appUrl, ws) {
  await h.seedStorage(page, { np_notebook_state: JSON.stringify(ws) });
  await page.goto(appUrl, { timeout: 60000 });
  await h.waitForApp(page);
}

// The documented inventory set (trust model §8.1). Every entry must appear in
// the doc and correspond to a real source id/class.
const INVENTORY = [
  '#btnNewNotebook', '#btnLoadExamples', '#btnOpenNotebook', '#btnSaveNotebook',
  '#btnExportMenu', '#btnRunAll', '#btnClearAllOutputs', '#btnToggleWidth',
  '#btnToggleVarInspector', '#btnCommandPalette', '#btnThemeToggle', '#fileInput',
  '#tabsList', '#btnAddTab', '.tab-item', '.tab-close',
  '.quick-add-btn', '#pkgInstallInput', '#btnInstallPkg',
  '.cell-run-btn', '.cell-lang-select', '.cell-action-btn',
  '#exportDropdown [role="menuitem"]',
  '#exportHtml', '#exportIpynb', '#exportJson', '#exportMarkdown',
  '#varInspectorDrawer', '#btnRefreshVars', '#btnCloseVarInspector',
  '#errorLogDrawer', '#btnClearErrorLog', '#btnCloseErrorLog',
  '[data-error-action]',
  '#saveStatusItem', '#statusErrorIndicator', '#statusErrorText', '#statusPythonRuntime',
  '#pyodideBanner', '#toastMessage',
  '#commandPaletteModal', '.cmd-palette', '#cmdPaletteLabel', '#cmdPaletteInput', '#cmdPaletteList',
];

// Two notebooks so the tab/close groups exist; the first cell throws so the
// dynamic error-log row controls can be inventoried in the same workspace.
function inventoryWorkspace() {
  return {
    activeId: 'nbA',
    notebooks: [
      {
        id: 'nbA',
        name: 'alpha.nb',
        cells: [
          cell('cThrow', 'javascript', "throw new Error('p5d inventory');"),
          cell('cDoc', 'markdown', '# Inventory fixture'),
        ],
      },
      {
        id: 'nbB',
        name: 'beta.nb',
        cells: [cell('b1', 'javascript', 'return 1;')],
      },
    ],
  };
}

const STATIC_CONTROLS = [
  '#btnNewNotebook', '#btnLoadExamples', '#btnOpenNotebook', '#btnSaveNotebook',
  '#btnExportMenu', '#btnRunAll', '#btnClearAllOutputs', '#btnToggleWidth',
  '#btnToggleVarInspector', '#btnCommandPalette', '#btnThemeToggle',
  '#btnAddTab', '#pkgInstallInput', '#btnInstallPkg', '#statusErrorIndicator',
];
const QUICK_ADD = ['.quick-add-btn[data-lang="python"]', '.quick-add-btn[data-lang="javascript"]',
  '.quick-add-btn[data-lang="html"]', '.quick-add-btn[data-lang="css"]',
  '.quick-add-btn[data-lang="json"]', '.quick-add-btn[data-lang="yaml"]',
  '.quick-add-btn[data-lang="markdown"]', '.quick-add-btn[data-lang="sql"]'];

function READ_CONTROL(selectors) {
  return selectors.map(function(sel) {
    const el = document.querySelector(sel);
    if (!el) return { sel: sel, missing: true };
    function name() {
      const lb = el.getAttribute('aria-labelledby');
      if (lb) {
        return lb.split(/\s+/).map(function(id) {
          const ref = document.getElementById(id);
          return ref ? (ref.textContent || '').trim() : '';
        }).join(' ').trim();
      }
      const aria = el.getAttribute('aria-label');
      if (aria && aria.trim()) return aria.trim();
      if (el.tagName === 'INPUT' || el.tagName === 'SELECT') {
        return (el.getAttribute('placeholder') || '').trim();
      }
      return (el.textContent || '').trim();
    }
    function role() {
      const explicit = el.getAttribute('role');
      if (explicit) return explicit;
      if (el.tagName === 'BUTTON') return 'button';
      if (el.tagName === 'SELECT') return 'combobox';
      if (el.tagName === 'INPUT') return el.type === 'file' ? 'button' : 'textbox';
      if (el.tagName === 'A') return 'link';
      return '';
    }
    const style = getComputedStyle(el);
    const visible = el.getClientRects().length > 0 && style.visibility !== 'hidden' &&
      style.display !== 'none';
    let focusable = false;
    if (visible && !el.disabled) {
      try { el.focus(); focusable = document.activeElement === el; } catch (e) { focusable = false; }
    }
    return {
      sel: sel,
      name: name(),
      role: role(),
      tag: el.tagName,
      tabIndex: el.tabIndex,
      visible: visible,
      focusable: focusable,
      disabled: !!el.disabled,
    };
  });
}

for (const origin of ORIGINS) {
  test.describe(`phase5d-inventory @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S6-17: the documented control inventory matches the live UI.
    // ---------------------------------------------------------------
    test('S6-17: every documented control has a name, role and keyboard path', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // One workspace for the whole row: two notebooks (tabs/closes) plus a
      // throwing cell (error-log row controls) and a Markdown cell.
      await openWorkspace(page, appUrl, inventoryWorkspace());

      // Static toolbar/quick-add/installer/status controls.
      const staticRows = await page.evaluate(READ_CONTROL, STATIC_CONTROLS.concat(QUICK_ADD));
      expect(staticRows.length).toBe(STATIC_CONTROLS.length + QUICK_ADD.length);
      for (const row of staticRows) {
        expect(row.missing, row.sel).toBeUndefined();
        expect(row.name, row.sel).not.toBe('');
        expect(row.role, row.sel).not.toBe('');
        expect(row.focusable, row.sel).toBe(true);
        // QA-P5D-03: focus() also succeeds on tabindex="-1"; a real Tab stop
        // needs a non-negative programmatic tab index.
        expect(row.tabIndex, row.sel).toBeGreaterThanOrEqual(0);
      }
      // QA-P5D-03 closure: the installer's documented name source is
      // aria-label, not merely the placeholder fallback.
      expect(((await page.locator('#pkgInstallInput').getAttribute('aria-label')) || '').trim().length)
        .toBeGreaterThan(0);

      // Tabs: role=tab names, roving tabindex, real named close buttons.
      await expect(page.locator('#tabsList')).toHaveAttribute('role', 'tablist');
      // AUD-P5D-03: the documented tablist name is asserted, not just its role.
      await expect(page.locator('#tabsList')).toHaveAttribute('aria-label', 'Notebooks');
      const tabs = await page.$$eval('#tabsList .tab-item', (els) => els.map((el) => ({
        role: el.getAttribute('role'),
        name: (el.getAttribute('aria-label') || el.textContent || '').trim(),
        tabIndex: el.getAttribute('tabindex'),
      })));
      expect(tabs.length).toBeGreaterThan(1);
      for (const tab of tabs) {
        expect(tab.role).toBe('tab');
        expect(tab.name.length).toBeGreaterThan(0);
        expect(['0', '-1']).toContain(tab.tabIndex);
      }
      const closes = await page.$$eval('#tabsList .tab-close', (els) => els.map((el) => ({
        tag: el.tagName,
        name: (el.getAttribute('aria-label') || '').trim(),
        tabIndex: el.tabIndex,
      })));
      expect(closes.length).toBe(tabs.length);
      for (const close of closes) {
        expect(close.tag).toBe('BUTTON');
        expect(close.name.length).toBeGreaterThan(0);
        expect(close.tabIndex).toBeGreaterThanOrEqual(0);
      }
      await page.locator('#tabsList .tab-close').first().focus();
      await expect(page.locator('#tabsList .tab-close').first()).toBeFocused();

      // Cell controls: name, role and Tab-stop, not merely focus().
      for (const sel of ['.cell-run-btn', '.cell-lang-select']) {
        const row = (await page.evaluate(READ_CONTROL, [sel]))[0];
        expect(row.missing, sel).toBeUndefined();
        expect(row.name, sel).not.toBe('');
        expect(row.role, sel).not.toBe('');
        expect(row.tabIndex, sel).toBeGreaterThanOrEqual(0);
        expect(row.focusable, sel).toBe(true);
      }
      await page.locator('.cell-run-btn').first().focus();
      await expect(page.locator('.cell-run-btn').first()).toBeFocused();
      await page.locator('.cell-lang-select').first().focus();
      await expect(page.locator('.cell-lang-select').first()).toBeFocused();
      const actions = await page.$$eval('.notebook-cell .cell-action-btn',
        (els) => els.map((el) => ({
          label: (el.getAttribute('aria-label') || '').trim(),
          tabIndex: el.tabIndex,
        })));
      expect(actions.length).toBeGreaterThan(0);
      for (const action of actions) {
        expect(action.label.length).toBeGreaterThan(0);
        // AUD-P5D-01: dynamically created cell actions are real Tab stops.
        expect(action.tabIndex).toBeGreaterThanOrEqual(0);
      }
      expect(new Set(actions.map((a) => a.label)).size).toBe(actions.length);

      // Export menu items exist and are keyboard reachable.
      await page.click('#btnExportMenu');
      const items = page.locator('#exportDropdown [role="menuitem"]');
      await expect(items).toHaveCount(4);
      for (let i = 0; i < 4; i++) {
        await expect(items.nth(i)).toHaveAttribute('role', 'menuitem');
        expect((await items.nth(i).textContent()).trim().length).toBeGreaterThan(0);
        // AUD-P5D-01: dynamic menu items are real Tab stops.
        expect(await items.nth(i).evaluate((el) => el.tabIndex)).toBeGreaterThanOrEqual(0);
      }
      await expect(items.first()).toBeFocused();
      await page.keyboard.press('Escape');

      // Inspector controls after opening the drawer.
      await page.click('#btnToggleVarInspector');
      await expect(page.locator('#varInspectorDrawer')).toHaveClass(/open/);
      // QA-P5D-03: drawer container semantics, not just its buttons.
      await expect(page.locator('#varInspectorDrawer')).toHaveAttribute('role', 'region');
      await expect(page.locator('#varInspectorDrawer')).toHaveAttribute('aria-label', 'Variable inspector');
      for (const sel of ['#btnRefreshVars', '#btnCloseVarInspector']) {
        const row = (await page.evaluate(READ_CONTROL, [sel]))[0];
        expect(row.name, sel).not.toBe('');
        expect(row.role, sel).not.toBe('');
        expect(row.focusable, sel).toBe(true);
        expect(row.tabIndex, sel).toBeGreaterThanOrEqual(0);
      }
      await page.click('#btnCloseVarInspector');

      // Error-log drawer and dynamic row buttons (the first cell throws).
      await h.runCell(page, 0);
      await expect(page.locator('.output-error')).toBeVisible({ timeout: 30000 });
      await page.click('#statusErrorIndicator');
      await expect(page.locator('#errorLogDrawer')).toBeVisible();
      await expect(page.locator('#errorLogDrawer')).toHaveAttribute('role', 'region');
      await expect(page.locator('#errorLogDrawer')).toHaveAttribute('aria-label', 'Error log');
      for (const sel of ['#btnClearErrorLog', '#btnCloseErrorLog']) {
        const row = (await page.evaluate(READ_CONTROL, [sel]))[0];
        expect(row.name, sel).not.toBe('');
        expect(row.role, sel).not.toBe('');
        expect(row.focusable, sel).toBe(true);
        expect(row.tabIndex, sel).toBeGreaterThanOrEqual(0);
      }
      const rowButtons = await page.$$eval('#errorLogList [data-error-action]', (els) => els.map((el) => ({
        tag: el.tagName,
        action: el.getAttribute('data-error-action'),
        name: (el.getAttribute('aria-label') || '').trim(),
        tabIndex: el.tabIndex,
      })));
      expect(rowButtons.length).toBeGreaterThanOrEqual(2);
      for (const btn of rowButtons) {
        expect(btn.tag).toBe('BUTTON');
        expect(['copy', 'dismiss']).toContain(btn.action);
        expect(btn.name.length).toBeGreaterThan(0);
        expect(btn.tabIndex).toBeGreaterThanOrEqual(0);
      }
      await page.click('#btnCloseErrorLog');

      // Palette overlay/dialog/list semantics, combobox names and keyboard target.
      await page.click('#btnCommandPalette');
      await expect(page.locator('#commandPaletteModal')).toHaveAttribute('role', 'presentation');
      const paletteDialog = page.locator('.cmd-palette');
      await expect(paletteDialog).toHaveAttribute('role', 'dialog');
      await expect(paletteDialog).toHaveAttribute('aria-modal', 'true');
      await expect(paletteDialog).toHaveAttribute('aria-labelledby', 'cmdPaletteLabel');
      expect((await page.locator('#cmdPaletteLabel').textContent()).trim().length).toBeGreaterThan(0);
      await expect(page.locator('#cmdPaletteList')).toHaveAttribute('role', 'listbox');
      await expect(page.locator('#cmdPaletteList')).toHaveAttribute('aria-label', 'Commands');
      const input = page.locator('#cmdPaletteInput');
      await expect(input).toHaveAttribute('role', 'combobox');
      await expect(input).toBeFocused();
      expect((await page.evaluate(READ_CONTROL, ['#cmdPaletteInput']))[0].name.length).toBeGreaterThan(0);
      const firstOption = page.locator('#cmdPaletteList [role="option"]').first();
      await expect(firstOption).toHaveAttribute('role', 'option');
      expect((await firstOption.textContent()).trim().length).toBeGreaterThan(0);
      const activeDescendant = await input.getAttribute('aria-activedescendant');
      expect(activeDescendant).toBeTruthy();
      await expect(page.locator('#' + activeDescendant)).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Escape');

      // Status/live elements and no positive tabindex anywhere.
      for (const sel of ['#saveStatusItem', '#statusPythonRuntime', '#pyodideBanner', '#toastMessage', '#statusErrorText']) {
        await expect(page.locator(sel)).toHaveAttribute('role', 'status');
      }
      // AUD-P5D-03: the live error count is announced from the documented span.
      await expect(page.locator('#statusErrorText')).toHaveAttribute('aria-live', 'polite');
      const positive = await page.$$eval('[tabindex]', (els) =>
        els.filter((el) => Number(el.getAttribute('tabindex')) > 0).length);
      expect(positive).toBe(0);

      // QA-P5D-03: the hidden file input still carries an explicit name/type.
      const fileInput = page.locator('#fileInput');
      await expect(fileInput).toHaveAttribute('type', 'file');
      expect(((await fileInput.getAttribute('aria-label')) || '').trim().length).toBeGreaterThan(0);

      // QA-P5D-02: source controls are a subset of the documented inventory.
      const appSource = fs.readFileSync(appPath, 'utf8');
      const markup = appSource.slice(0, appSource.indexOf('<script>'));
      const staticIds = Array.from(markup.matchAll(
        /<(?:button|input|select|textarea)\b[^>]*\sid="([A-Za-z0-9_-]+)"/g
      )).map((m) => m[1]);
      expect(staticIds.length).toBeGreaterThan(10);
      const documentedIds = new Set(INVENTORY
        .filter((m) => m.startsWith('#') && m.indexOf(' ') === -1 && m.indexOf('[') === -1)
        .map((m) => m.slice(1)));
      for (const id of staticIds) expect(documentedIds.has(id), id).toBe(true);
      // QA-P5D-02 / AUD-P5D-02: every static interactive-role control with an id
      // must be documented, not only the four tag types or role=button.
      const interactiveRoles = new Set([
        'button', 'menuitem', 'tab', 'option', 'combobox', 'textbox',
        'checkbox', 'radio', 'switch', 'link',
      ]);
      // Explicit roles plus the implicit roles of standard interactive tags
      // (QA AUD-P5D-02 closure: an <a href> or <summary> id must not escape).
      const roleOf = (tagText) => {
        const explicit = /\brole="([a-z]+)"/i.exec(tagText);
        if (explicit) return explicit[1].toLowerCase();
        const tag = /^<([a-z]+)/i.exec(tagText);
        if (!tag) return '';
        const name = tag[1].toLowerCase();
        if (name === 'button' || name === 'summary') return 'button';
        if (name === 'select') return 'combobox';
        if (name === 'textarea') return 'textbox';
        if (name === 'a') return /\bhref\s*=/i.test(tagText) ? 'link' : '';
        if (name === 'input') {
          const type = (/\btype="([a-z]+)"/i.exec(tagText) || [null, 'text'])[1].toLowerCase();
          if (type === 'checkbox' || type === 'radio') return type;
          if (type === 'button' || type === 'submit' || type === 'reset') return 'button';
          return 'textbox';
        }
        return '';
      };
      const roleIds = [];
      for (const m of markup.matchAll(/<[a-z][^>]*>/gi)) {
        const tagText = m[0];
        if (!interactiveRoles.has(roleOf(tagText))) continue;
        const idMatch = /\bid="([A-Za-z0-9_-]+)"/i.exec(tagText);
        if (idMatch) roleIds.push(idMatch[1]);
      }
      expect(roleIds.length).toBeGreaterThan(0);
      for (const id of roleIds) expect(documentedIds.has(id), id).toBe(true);

      // The documented table names every inventoried selector/id.
      const trust = read('docs/security/Notebook_Studio_Trust_Model.md');
      expect(trust).toContain('### 8.1 Control inventory');
      for (const marker of INVENTORY) expect(trust, marker).toContain(marker);
      for (const marker of INVENTORY) {
        if (marker.startsWith('#') && marker.indexOf(' ') === -1 && marker.indexOf('[') === -1) {
          expect(appSource, marker).toContain(marker.slice(1));
        }
      }

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-18: denied clipboard is honest and no new permission is requested.
    // ---------------------------------------------------------------
    test('S6-18: denied clipboard reports failure and no new permission is used', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e && e.message ? e.message : String(e)));
      await page.addInitScript(() => {
        // API-boundary double (clipboard denial) — labeled per Phase 5 rules.
        window.__clipboardCalls = 0;
        window.__clipboardText = null;
        const denied = {
          writeText: function(text) {
            window.__clipboardCalls++;
            window.__clipboardText = String(text);
            return Promise.reject(new Error('clipboard denied by test'));
          },
        };
        try {
          Object.defineProperty(navigator, 'clipboard', { value: denied, configurable: true });
        } catch (e) {
          navigator.clipboard = denied;
        }
      });
      const fixture = h.fixtureWorkspace();
      await openWorkspace(page, appUrl, fixture);
      await page.locator('.cell-action-btn[data-action="copy"]').first().click();
      await expect(page.locator('#toastMessage')).toHaveText(/Copy failed/i, { timeout: 15000 });
      expect(await page.evaluate(() => window.__clipboardCalls)).toBe(1);
      // QA-P5D-06: the denied write received exactly the cell source.
      expect(await page.evaluate(() => window.__clipboardText)).toBe(fixture.notebooks[0].cells[0].content);
      expect(await h.errorCount(page)).toBeGreaterThan(0);
      expect(pageErrors).toEqual([]);
      await page.click('#statusErrorIndicator');
      await expect(page.locator('#errorLogList')).toContainText('Copy failed');
      await page.click('#btnCloseErrorLog');

      // No permission API outside the documented inventory is used.
      const app = fs.readFileSync(appPath, 'utf8');
      for (const forbidden of [
        /new\s+(?:window\.)?Notification\b/i, /\bwindow\.Notification\b/i,
        /Notification\.requestPermission/i, /navigator\.permissions/i,
        /requestPermission\s*\(/i, /navigator\.geolocation/i, /navigator\.mediaDevices/i,
        /getUserMedia/i, /getDisplayMedia/i, /navigator\.share\b/i, /navigator\.storage\.(persist|estimate)/i,
        /navigator\.(usb|serial|bluetooth|hid|wakeLock|credentials)\b/i,
        /navigator\s*\[\s*['"](?:share|permissions|geolocation|mediaDevices|usb|serial|bluetooth|hid|wakeLock|credentials|clipboard|storage)\b/i,
        // AUD-P5D-04: any bracket/optional-chaining global access (computed
        // keys included) is outside the documented permission surfaces.
        /navigator\s*\[/i, /window\s*\[/i, /globalThis\s*\[/i,
        /navigator\s*\?\./i, /window\s*\?\./i, /globalThis\s*\?\./i,
        /showDirectoryPicker/i, /navigator\.clipboard\.read(Text)?\b/i,
      ]) {
        expect(app, String(forbidden)).not.toMatch(forbidden);
      }
      // QA-P5D-05: positive allowlist — the only navigator surface is clipboard.
      const navigatorProps = Array.from(new Set(
        (app.match(/navigator\.[A-Za-z]+/g) || []).map((s) => s.slice('navigator.'.length))
      )).sort();
      expect(navigatorProps).toEqual(['clipboard']);
      const trust = read('docs/security/Notebook_Studio_Trust_Model.md');
      for (const marker of [
        '### 8.2 Permission and denial inventory',
        'Browser storage', 'Clipboard', 'Open file picker', 'Save file picker',
        'Downloads', 'Essential CDN', 'Not requested', 'Permissions API',
      ]) {
        expect(trust, marker).toContain(marker);
      }

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-20: a Mermaid-looking fence is plain code and adds no error.
    // ---------------------------------------------------------------
    test('S6-20: a mermaid fence renders as code without Mermaid/MathJax', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const consoleErrors = [];
      page.on('console', (m) => {
        if (m.type() === 'error') consoleErrors.push(m.text());
      });
      const requestUrls = [];
      page.on('request', (r) => requestUrls.push(r.url()));
      const fence = String.fromCharCode(96).repeat(3);
      const source = [
        '# Mermaid decision',
        '',
        fence + 'mermaid',
        'graph TD; A-->B',
        fence,
      ].join('\n');
      await openWorkspace(page, appUrl, workspace([cell('md', 'markdown', source)]));
      await h.runCell(page, 0);
      const rendered = page.locator('.markdown-rendered-view');
      await expect(rendered).toBeVisible({ timeout: 30000 });
      await expect(rendered.locator('h1')).toHaveText('Mermaid decision');
      await expect(rendered.locator('pre code')).toContainText('graph TD; A-->B');
      expect(await rendered.locator('.mermaid').count()).toBe(0);
      expect(await rendered.locator('.katex').count()).toBe(0);
      // QA-P5D-07: MathJax's rendered node class and any Mermaid/MathJax global
      // or asset request are also absent.
      expect(await rendered.locator('.mjx-container').count()).toBe(0);
      const globals = await page.evaluate(() => ({
        mermaid: typeof window.mermaid,
        mathjax: typeof window.MathJax,
        katex: typeof window.katex,
      }));
      expect(globals).toEqual({ mermaid: 'undefined', mathjax: 'undefined', katex: 'undefined' });
      expect(requestUrls.filter((url) => /mermaid|mathjax|katex/i.test(url))).toEqual([]);
      expect(consoleErrors.filter((text) => /mermaid|mathjax|katex/i.test(text))).toEqual([]);
      expect(await h.errorCount(page)).toBe(0);

      const app = fs.readFileSync(appPath, 'utf8');
      expect(app).not.toMatch(/mermaid|mathjax|katex/i);
      const trust = read('docs/security/Notebook_Studio_Trust_Model.md');
      for (const marker of [
        '### 8.3 Mermaid/MathJax decision',
        'not implemented',
        'separate',
        'Mermaid',
        'MathJax',
      ]) {
        expect(trust, marker).toContain(marker);
      }
      const record = read('docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md');
      expect(record).toContain('## 4. Batch P5-D');
      expect(record).toContain('S6-20');

      mon.expectNone();
    });
  });
}
