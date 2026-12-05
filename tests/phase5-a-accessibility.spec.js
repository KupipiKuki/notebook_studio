// Phase 5 P5-A accessibility matrix (docs/remediation/Notebook_Studio_Phase5_Handoff.md §5).
// Rows S6-01..S6-07 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts). NB_APP_PATH runs the whole spec against the byte-exact Phase 4
// app for the negative control.
//
// All accessibility checks are DOM/Playwright assertions: no axe or other new
// dependency is added. Contrast is computed from real computed styles. No app
// test hooks; no .skip/.only; no fixed sleeps.

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

// Fixed contrast set (handoff §3.1): body, status, buttons, code and error text.
const CONTRAST_SELECTORS = [
  'body',
  '#saveStatusText',
  '#btnNewNotebook',
  '#btnSaveNotebook',
  '.cell-prompt',
  '.cell-run-btn',
  '.CodeMirror',
  '.output-error',
  '.error-log-msg',
  '.error-log-time',
  '.error-log-tag',
  '.error-log-badge',
];

function workspace(cells, id = 'nbP5A', name = 'phase5a.nb') {
  return { activeId: id, notebooks: [{ id: id, name: name, cells: cells }] };
}

function throwingWorkspace() {
  return workspace([
    {
      id: 'cThrow',
      type: 'code',
      language: 'javascript',
      content: [
        '// p5a-contrast comment',
        'function alpha(value) {',
        '  return "text" + 42;',
        '}',
        "throw new Error('p5a-contrast');",
      ].join('\n'),
      executionCount: null,
    },
    {
      id: 'cDoc',
      type: 'markdown',
      language: 'markdown',
      content: '# Phase 5 accessibility\n\nContrast fixture.',
      executionCount: null,
    },
  ]);
}

async function openWorkspace(page, appUrl, ws) {
  await h.seedStorage(page, { np_notebook_state: JSON.stringify(ws) });
  await page.goto(appUrl, { timeout: 60000 });
  await h.waitForApp(page);
}

// Measurement-only: settle theme/color transitions so computed colours are the
// final token values. This does not change the app; it removes transient
// interpolation from the contrast probe.
async function freezeTransitions(page) {
  await page.addStyleTag({
    content: '*, *::before, *::after { transition: none !important; animation: none !important; }',
  });
}

// Accessible-name approximation in the page: aria-labelledby, aria-label, then
// visible text. Title is deliberately NOT accepted as the contract (handoff
// §3.1 requires an explicit accessible name).
async function accessibleNames(page, selector) {
  return page.$$eval(selector, (els) => els.map((el) => {
    const labelledby = el.getAttribute('aria-labelledby');
    if (labelledby) {
      return labelledby.split(/\s+/)
        .map((id) => {
          const ref = document.getElementById(id);
          return ref ? (ref.textContent || '').trim() : '';
        }).join(' ').trim();
    }
    const aria = el.getAttribute('aria-label');
    if (aria && aria.trim()) return aria.trim();
    return (el.textContent || '').trim();
  }));
}

async function measureContrast(page, selectors) {
  return page.evaluate((list) => {
    function parseColor(value) {
      const m = /rgba?\(([^)]+)\)/.exec(value || '');
      if (!m) return null;
      const parts = m[1].split(',').map((v) => parseFloat(v));
      return {
        r: parts[0],
        g: parts[1],
        b: parts[2],
        a: parts.length > 3 ? parts[3] : 1,
      };
    }
    function blend(fg, bg) {
      const a = fg.a;
      return {
        r: fg.r * a + bg.r * (1 - a),
        g: fg.g * a + bg.g * (1 - a),
        b: fg.b * a + bg.b * (1 - a),
        a: 1,
      };
    }
    function effectiveBackground(el) {
      const layers = [];
      let node = el;
      while (node && node.nodeType === 1) {
        const c = parseColor(getComputedStyle(node).backgroundColor);
        if (c && c.a > 0) {
          layers.push(c);
          if (c.a >= 1) break;
        }
        node = node.parentElement;
      }
      let bg = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) bg = blend(layers[i], bg);
      return bg;
    }
    function channel(v) {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    }
    function luminance(c) {
      return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
    }
    function ratio(a, b) {
      const la = luminance(a);
      const lb = luminance(b);
      const hi = Math.max(la, lb);
      const lo = Math.min(la, lb);
      return (hi + 0.05) / (lo + 0.05);
    }
    return list.map((selector) => {
      const el = document.querySelector(selector);
      if (!el) return { selector: selector, ratio: null, reason: 'missing element' };
      const cs = getComputedStyle(el);
      const fg = parseColor(cs.color);
      const bg = effectiveBackground(el);
      if (!fg) return { selector: selector, ratio: null, reason: 'unparsed color' };
      const fgOnBg = blend(fg, bg);
      return {
        selector: selector,
        ratio: Number(ratio(fgOnBg, bg).toFixed(2)),
        fontSize: cs.fontSize,
      };
    });
  }, selectors);
}

async function ensureTheme(page, theme) {
  const current = await page.locator('html').getAttribute('data-theme');
  if (current !== theme) {
    await page.click('#btnThemeToggle');
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  }
}

for (const origin of ORIGINS) {
  test.describe(`phase5a-accessibility @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S6-01: accessible names and roles.
    // ---------------------------------------------------------------
    test('S6-01: every control has an explicit accessible name and role', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, h.fixtureWorkspace());

      // Toolbar buttons: visible text or aria-label; icon-only controls must be
      // labelled (title alone is not the contract).
      const toolbarNames = await accessibleNames(page, '.header-actions button');
      expect(toolbarNames.length).toBeGreaterThan(0);
      for (const name of toolbarNames) expect(name.length).toBeGreaterThan(0);
      expect(new Set(toolbarNames).size).toBe(toolbarNames.length);

      const iconOnly = await page.$$eval('.header-actions button', (els) => els
        .filter((el) => !(el.textContent || '').trim())
        .map((el) => (el.getAttribute('aria-label') || '').trim()));
      expect(iconOnly.length).toBeGreaterThan(0);
      for (const label of iconOnly) expect(label.length).toBeGreaterThan(0);

      // Tabs and real close buttons.
      await expect(page.locator('#tabsList')).toHaveAttribute('role', 'tablist');
      const tabs = page.locator('#tabsList .tab-item');
      const tabCount = await tabs.count();
      expect(tabCount).toBeGreaterThan(1);
      const tabNames = await accessibleNames(page, '#tabsList .tab-item');
      expect(tabNames.length).toBe(tabCount);
      for (const name of tabNames) expect(name.length).toBeGreaterThan(0);
      expect(new Set(tabNames).size).toBe(tabNames.length);
      for (let i = 0; i < tabCount; i++) {
        await expect(tabs.nth(i)).toHaveAttribute('role', 'tab');
      }
      const closeTags = await page.$$eval('#tabsList .tab-close', (els) => els.map((el) => ({
        tag: el.tagName,
        label: (el.getAttribute('aria-label') || '').trim(),
      })));
      expect(closeTags.length).toBe(tabCount);
      for (const close of closeTags) {
        expect(close.tag).toBe('BUTTON');
        expect(close.label.length).toBeGreaterThan(0);
      }
      expect(new Set(closeTags.map((c) => c.label)).size).toBe(closeTags.length);

      // Cell actions: labelled and unique across the visible cells.
      const actionLabels = await page.$$eval('.notebook-cell .cell-action-btn', (els) =>
        els.map((el) => (el.getAttribute('aria-label') || '').trim()));
      expect(actionLabels.length).toBeGreaterThan(0);
      for (const label of actionLabels) expect(label.length).toBeGreaterThan(0);
      expect(new Set(actionLabels).size).toBe(actionLabels.length);
      for (const langLabel of await accessibleNames(page, '.notebook-cell .cell-lang-select')) {
        expect(langLabel.length).toBeGreaterThan(0);
      }

      // Dropdown menu items, status toggle, drawer close and palette input.
      const menuNames = await accessibleNames(page, '#exportDropdown [role="menuitem"]');
      expect(menuNames.length).toBe(4);
      for (const name of menuNames) expect(name.length).toBeGreaterThan(0);
      expect(new Set(menuNames).size).toBe(menuNames.length);
      await expect(page.locator('#statusErrorIndicator')).toHaveAttribute('role', 'button');
      expect((await accessibleNames(page, '#statusErrorIndicator'))[0].length).toBeGreaterThan(0);
      const drawerCloseNames = [];
      for (const sel of ['#btnCloseVarInspector', '#btnCloseErrorLog']) {
        await expect(page.locator(sel)).toHaveJSProperty('tagName', 'BUTTON');
        const name = (await accessibleNames(page, sel))[0];
        expect(name.length).toBeGreaterThan(0);
        drawerCloseNames.push(name);
      }
      expect(new Set(drawerCloseNames).size).toBe(drawerCloseNames.length);
      // Dynamic error-log row copy/dismiss buttons are inventoried with the
      // runtime controls in S6-17 (P5-D); the drawer-level controls above are
      // the static S6-01 set.
      await expect(page.locator('#cmdPaletteInput')).toHaveAttribute('role', 'combobox');
      expect((await accessibleNames(page, '#cmdPaletteInput'))[0].length).toBeGreaterThan(0);

      // No positive tabindex anywhere (roving tabindex uses 0/-1 only).
      const positive = await page.$$eval('[tabindex]', (els) =>
        els.filter((el) => Number(el.getAttribute('tabindex')) > 0).length);
      expect(positive).toBe(0);

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-01b (split from S6-01): export-menu keyboard contract.
    // ---------------------------------------------------------------
    test('S6-01b: export menu arrows, Esc restore and Tab continuation', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, h.fixtureWorkspace());

      const trigger = page.locator('#btnExportMenu');
      const menu = page.locator('#exportDropdown');
      const items = page.locator('#exportDropdown [role="menuitem"]');
      await expect(items).toHaveCount(4);

      await trigger.click();
      await expect(menu).toHaveClass(/show/);
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await expect(items.nth(0)).toBeFocused();
      await page.keyboard.press('ArrowDown');
      await expect(items.nth(1)).toBeFocused();
      await page.keyboard.press('ArrowUp');
      await expect(items.nth(0)).toBeFocused();
      await page.keyboard.press('End');
      await expect(items.nth(3)).toBeFocused();
      await page.keyboard.press('Home');
      await expect(items.nth(0)).toBeFocused();

      // Esc closes and returns focus to the trigger.
      await page.keyboard.press('Escape');
      await expect(menu).not.toHaveClass(/show/);
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      await expect(trigger).toBeFocused();

      // Tab closes and lets focus continue to the next control (the trigger is
      // before the menu in DOM order, so the next control is Run All).
      await trigger.click();
      await expect(items.nth(0)).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(menu).not.toHaveClass(/show/);
      await expect(page.locator('#btnRunAll')).toBeFocused();

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-02: tablist keyboard model and content preservation.
    // ---------------------------------------------------------------
    test('S6-02: tabs are role=tab with roving tabindex, arrows, Enter and Space', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, h.fixtureWorkspace());

      // Type into alpha's code cell, then switch away and back.
      await h.editCell(page, 1, '// p5a alpha changed');
      const typed = await h.getCellContent(page, 1);
      expect(typed).toContain('p5a alpha changed');

      const tabs = page.locator('#tabsList .tab-item');
      await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
      await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'false');
      const roving = await page.$$eval('#tabsList .tab-item', (els) =>
        els.map((el) => el.getAttribute('tabindex')));
      expect(roving.filter((v) => v === '0').length).toBe(1);
      expect(roving[0]).toBe('0');
      expect(roving.slice(1).every((v) => v === '-1')).toBe(true);

      await tabs.nth(0).focus();
      await expect(tabs.nth(0)).toBeFocused();
      await page.keyboard.press('ArrowRight');
      await expect(tabs.nth(1)).toBeFocused();
      // Focus moves without activating: aria-selected stays on the active tab.
      await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');

      await page.keyboard.press('Enter');
      await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
      await expect(tabs.nth(1)).toHaveAttribute('tabindex', '0');
      await expect(tabs.nth(0)).toHaveAttribute('tabindex', '-1');
      await expect(tabs.nth(1)).toBeFocused();

      // Activate alpha again with the keyboard; the typed content survives.
      await page.keyboard.press('ArrowLeft');
      await expect(tabs.nth(0)).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
      // Activation re-renders the tab list and focuses the active tab on the
      // next frame; wait for that focus before sending the next key.
      await expect(tabs.nth(0)).toBeFocused();
      expect(await h.getCellContent(page, 1)).toBe(typed);

      // Home/End move focus; Space activates the focused tab.
      await page.keyboard.press('End');
      await expect(tabs.nth(1)).toBeFocused();
      await page.keyboard.press('Home');
      await expect(tabs.nth(0)).toBeFocused();
      await page.keyboard.press('End');
      await expect(tabs.nth(1)).toBeFocused();
      await page.keyboard.press(' ');
      await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-03: command palette dialog, focus trap and focus restore.
    // ---------------------------------------------------------------
    test('S6-03: palette is a modal dialog with a focus trap and restore', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, h.fixtureWorkspace());

      const dialog = page.locator('#commandPaletteModal [role="dialog"]');
      const input = page.locator('#cmdPaletteInput');

      await page.click('#btnCommandPalette');
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute('aria-modal', 'true');
      const label = await page.evaluate(() => {
        const d = document.querySelector('#commandPaletteModal [role="dialog"]');
        const id = d.getAttribute('aria-labelledby');
        const ref = id ? document.getElementById(id) : null;
        return ref ? (ref.textContent || '').trim() : '';
      });
      expect(label.length).toBeGreaterThan(0);
      await expect(input).toBeFocused();

      // Tab and Shift+Tab stay inside the dialog.
      for (let i = 0; i < 3; i++) {
        await page.keyboard.press('Tab');
        await expect(input).toBeFocused();
      }
      await page.keyboard.press('Shift+Tab');
      await expect(input).toBeFocused();

      // Arrow navigation updates aria-activedescendant and aria-selected.
      await page.keyboard.press('ArrowDown');
      const activeDescendant = await input.getAttribute('aria-activedescendant');
      expect(activeDescendant).toBeTruthy();
      await expect(page.locator('#' + activeDescendant)).toHaveAttribute('aria-selected', 'true');

      // Esc closes and restores focus to the opener.
      await page.keyboard.press('Escape');
      await expect(page.locator('#commandPaletteModal')).not.toHaveClass(/show/);
      await expect(page.locator('#btnCommandPalette')).toBeFocused();

      // F1 opens; an overlay click closes and restores focus to the opener.
      await page.keyboard.press('F1');
      await expect(dialog).toBeVisible();
      await expect(input).toBeFocused();
      await page.locator('#commandPaletteModal').click({ position: { x: 4, y: 4 } });
      await expect(page.locator('#commandPaletteModal')).not.toHaveClass(/show/);
      await expect(page.locator('#btnCommandPalette')).toBeFocused();

      // Ctrl+K is the third documented opener; Escape restores focus again.
      await page.keyboard.press('Control+k');
      await expect(dialog).toBeVisible();
      await expect(input).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.locator('#commandPaletteModal')).not.toHaveClass(/show/);
      await expect(page.locator('#btnCommandPalette')).toBeFocused();

      // AUD-P5A-01: a repeated open while the palette is visible must not
      // rebind the opener to the input; Esc still returns to the true opener.
      await page.keyboard.press('F1');
      await expect(dialog).toBeVisible();
      await expect(input).toBeFocused();
      await page.keyboard.press('F1');
      await expect(dialog).toBeVisible();
      await expect(input).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.locator('#commandPaletteModal')).not.toHaveClass(/show/);
      await expect(page.locator('#btnCommandPalette')).toBeFocused();

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-04: drawer semantics, Esc and focus restore, readable in both themes.
    // ---------------------------------------------------------------
    test('S6-04: inspector and error log expose drawer semantics and focus restore', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, throwingWorkspace());
      await freezeTransitions(page);

      // Variable inspector.
      const inspector = page.locator('#varInspectorDrawer');
      const inspectorToggle = page.locator('#btnToggleVarInspector');
      await expect(inspector).toHaveAttribute('role', 'region');
      await expect(inspector).toHaveAttribute('aria-label', 'Variable inspector');
      await expect(inspector).toHaveAttribute('aria-hidden', 'true');
      await inspectorToggle.click();
      await expect(inspector).toHaveClass(/open/);
      await expect(inspector).toHaveAttribute('aria-hidden', 'false');
      await expect(inspectorToggle).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Escape');
      await expect(inspector).not.toHaveClass(/open/);
      await expect(inspector).toHaveAttribute('aria-hidden', 'true');
      await expect(inspectorToggle).toHaveAttribute('aria-expanded', 'false');
      await expect(inspectorToggle).toBeFocused();

      // Inspector text stays readable in both themes.
      for (const theme of ['dark', 'light']) {
        await ensureTheme(page, theme);
        await inspectorToggle.click();
        const [measure] = await measureContrast(page, ['.var-inspector-title']);
        expect(measure.ratio, `${theme} .var-inspector-title`).toBeGreaterThanOrEqual(4.5);
        await page.click('#btnCloseVarInspector');
        await expect(inspectorToggle).toBeFocused();
      }

      // Produce a real error, then exercise the error-log drawer.
      await h.runCell(page, 0);
      await expect(page.locator('.output-error')).toBeVisible({ timeout: 30000 });
      await expect.poll(() => h.errorCount(page), { timeout: 30000 }).toBeGreaterThan(0);

      const drawer = page.locator('#errorLogDrawer');
      const statusToggle = page.locator('#statusErrorIndicator');
      await expect(drawer).toHaveAttribute('role', 'region');
      await expect(drawer).toHaveAttribute('aria-label', 'Error log');
      await expect(drawer).toHaveAttribute('aria-hidden', 'true');
      await statusToggle.click();
      await expect(drawer).toBeVisible();
      await expect(drawer).toHaveAttribute('aria-hidden', 'false');
      await expect(statusToggle).toHaveAttribute('aria-expanded', 'true');
      await page.keyboard.press('Escape');
      await expect(drawer).toBeHidden();
      await expect(drawer).toHaveAttribute('aria-hidden', 'true');
      await expect(statusToggle).toHaveAttribute('aria-expanded', 'false');
      await expect(statusToggle).toBeFocused();

      // Close button path restores focus too.
      await statusToggle.click();
      await expect(drawer).toBeVisible();
      await page.click('#btnCloseErrorLog');
      await expect(drawer).toBeHidden();
      await expect(statusToggle).toBeFocused();

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-05: live regions announce without moving focus.
    // ---------------------------------------------------------------
    test('S6-05: toast, save, error and Python status are live regions', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, throwingWorkspace());

      const regions = [
        '#toastMessage',
        '#saveStatusItem',
        '#pyodideBanner',
        '#statusPythonRuntime',
      ];
      for (const sel of regions) {
        await expect(page.locator(sel)).toHaveAttribute('role', 'status');
        await expect(page.locator(sel)).toHaveAttribute('aria-live', 'polite');
      }
      await expect(page.locator('#toastMessage')).toHaveAttribute('aria-atomic', 'true');
      await expect(page.locator('#saveStatusItem')).toHaveAttribute('aria-live', 'polite');
      await expect(page.locator('#statusErrorText')).toHaveAttribute('role', 'status');
      await expect(page.locator('#statusErrorText')).toHaveAttribute('aria-live', 'polite');

      // Toast text updates without stealing focus (triggered from script so the
      // focused control does not change).
      const anchor = page.locator('#btnNewNotebook');
      await anchor.focus();
      await expect(anchor).toBeFocused();
      await page.evaluate(() => document.getElementById('btnToggleWidth').click());
      await expect(page.locator('#toastMessage')).not.toHaveText('');
      expect((await page.locator('#toastMessage').textContent()).trim().length).toBeGreaterThan(0);
      await expect(anchor).toBeFocused();

      // Error count changes through the real run path and the live text updates.
      await h.runCell(page, 0);
      await expect(page.locator('.output-error')).toBeVisible({ timeout: 30000 });
      await expect.poll(() => h.errorCount(page), { timeout: 30000 }).toBeGreaterThan(0);
      await expect(page.locator('#statusErrorText')).toHaveText(/Error/);

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-06: AA contrast in both themes.
    // ---------------------------------------------------------------
    test('S6-06: tested text meets AA contrast in dark and light themes', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, throwingWorkspace());
      await freezeTransitions(page);

      await h.runCell(page, 0);
      await expect(page.locator('.output-error')).toBeVisible({ timeout: 30000 });
      await page.click('#statusErrorIndicator');
      await expect(page.locator('#errorLogDrawer')).toBeVisible();

      for (const theme of ['dark', 'light']) {
        await ensureTheme(page, theme);
        const results = await measureContrast(page, CONTRAST_SELECTORS);
        for (const row of results) {
          expect(row.ratio, `${theme} ${row.selector} (${row.reason || 'measured'})`)
            .not.toBeNull();
          expect(row.ratio, `${theme} ${row.selector}`).toBeGreaterThanOrEqual(4.5);
        }

        // White text sits on a gradient (brand badge, Run All). Check both
        // endpoint colours from the computed custom property, since a gradient
        // has no plain backgroundColor for the generic measurement.
        const gradientMin = await page.evaluate(() => {
          const raw = getComputedStyle(document.documentElement)
            .getPropertyValue('--accent-gradient');
          const hexes = (raw.match(/#[0-9a-f]{6}/gi) || []);
          function lum(h) {
            const c = [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255)
              .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
            return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
          }
          const ratios = hexes.map((h) => 1.05 / (lum(h) + 0.05));
          return ratios.length ? Math.min.apply(null, ratios) : null;
        });
        expect(gradientMin, `${theme} gradient endpoints`).not.toBeNull();
        expect(gradientMin, `${theme} white on gradient endpoints`).toBeGreaterThanOrEqual(4.5);

        // QA-P5A-01: measure every syntax-token class actually rendered in the
        // code cell, not just the CodeMirror container text. Scoped to the cell
        // so markdown-mode tokens cannot mask the code claim.
        const tokenSelectors = await page.$$eval(
          '.notebook-cell[data-cell-id="cThrow"] .CodeMirror span[class*="cm-"]',
          (els) => {
            const classes = new Set();
            for (const el of els) {
              for (const cls of el.classList) {
                if (cls.indexOf('cm-') === 0) classes.add(cls);
              }
            }
            return Array.from(classes).sort()
              .map((cls) => '[data-cell-id="cThrow"] .' + cls);
          });
        expect(tokenSelectors.length, `${theme} syntax-token selectors`).toBeGreaterThan(0);
        const tokenResults = await measureContrast(page, tokenSelectors);
        for (const row of tokenResults) {
          expect(row.ratio, `${theme} token ${row.selector} (${row.reason || 'measured'})`)
            .not.toBeNull();
          expect(row.ratio, `${theme} token ${row.selector}`).toBeGreaterThanOrEqual(4.5);
        }
      }

      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S6-07: narrow viewports (360x640 and 768x1024).
    // ---------------------------------------------------------------
    test('S6-07: no horizontal overflow and all cell actions stay reachable', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.setViewportSize({ width: 360, height: 640 });
      await openWorkspace(page, appUrl, h.fixtureWorkspace());

      async function assertNarrow(width) {
        const overflow = await page.evaluate(() => {
          const doc = document.documentElement;
          const body = document.body;
          return Math.max(doc.scrollWidth, body.scrollWidth) - window.innerWidth;
        });
        expect(overflow, `page horizontal overflow at ${width}px`).toBeLessThanOrEqual(1);

        const headerWrap = await page.$eval('.app-header',
          (el) => getComputedStyle(el).flexWrap);
        expect(headerWrap, `header wraps at ${width}px`).toBe('wrap');
        const toolbarWrap = await page.$eval('.notebook-toolbar',
          (el) => getComputedStyle(el).flexWrap);
        expect(toolbarWrap, `toolbar wraps at ${width}px`).toBe('wrap');
        const tabOverflow = await page.$eval('.tabbar-container',
          (el) => getComputedStyle(el).overflowX);
        expect(['auto', 'scroll'], `tab bar scrolls at ${width}px`).toContain(tabOverflow);

        // The tab close control is focusable and inside the viewport; the 768
        // pass also activates it to prove the required close action works.
        const closeBtn = page.locator('#tabsList .tab-close').first();
        await closeBtn.focus();
        await expect(closeBtn).toBeFocused();
        const closeBox = await closeBtn.boundingBox();
        expect(closeBox, `tab close box at ${width}px`).not.toBeNull();
        expect(closeBox.x, `tab close left at ${width}px`).toBeGreaterThanOrEqual(-1);
        expect(closeBox.x + closeBox.width, `tab close right at ${width}px`)
          .toBeLessThanOrEqual(width + 1);
        if (width === 768) {
          const before = await page.locator('.tab-item').count();
          expect(before).toBeGreaterThan(1);
          await closeBtn.click();
          await expect(page.locator('.tab-item')).toHaveCount(before - 1);
        }

        // Run and close/copy actions remain focusable and inside the viewport.
        for (const sel of ['.cell-run-btn', '.cell-action-btn[data-action="copy"]']) {
          const action = page.locator(sel).first();
          await action.focus();
          await expect(action).toBeFocused();
          const box = await action.boundingBox();
          expect(box, `${sel} box at ${width}px`).not.toBeNull();
          expect(box.x, `${sel} left at ${width}px`).toBeGreaterThanOrEqual(-1);
          expect(box.x + box.width, `${sel} right at ${width}px`).toBeLessThanOrEqual(width + 1);
        }
      }

      await assertNarrow(360);

      await page.setViewportSize({ width: 768, height: 1024 });
      await assertNarrow(768);

      mon.expectNone();
    });
  });
}
