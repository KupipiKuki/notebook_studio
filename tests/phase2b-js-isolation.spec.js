// Phase 2 P2-B security matrix (docs/remediation/Notebook_Studio_Phase2B_Handoff.md §9).
// Rows S3-01..S3-11 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts, synthetic storage); S3-12 is an origin-independent static
// source guard. The NB_APP_PATH override (tests/helpers.js) runs this whole
// spec against the byte-exact pre-P2-B app for the required negative control.
//
// No app test hooks: the `data-nb-js-runner` attribute is a stable DOM marker,
// not a functional hook. No .skip/.only — a blocked environment item is
// reported as blocked, never passed.

import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

// §9: the ONLY permitted extraAllow entries are the CSP-refusal console lines
// caused by S3-04's deliberate egress probes (Chromium/Firefox wordings) —
// narrow substrings, never a broad allowlist that could hide an app error.
const CSP_REFUSAL_ALLOW = [
  'Content Security Policy',
  'Content-Security-Policy',
  'Refused to connect',
  'Refused to load',
];

// --- Synthetic fixtures (handoff §9.1) ---------------------------------------

function cell(id, language, content) {
  return { id, type: language === 'markdown' ? 'markdown' : 'code', language, content, executionCount: null };
}

function workspace(cells, id = 'nbS3') {
  return { activeId: id, notebooks: [{ id, name: 'phase2b.nb', cells }] };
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

/** Click the real run button and wait for the prompt to leave [*] (expect.poll). */
async function runCellAndWait(page, index) {
  const prompt = page.locator('.notebook-cell').nth(index).locator('.cell-prompt');
  await page.locator('.notebook-cell').nth(index).locator('.cell-run-btn').click();
  await waitPromptLeaveRunning(prompt);
}

/**
 * Wait until a run that was just clicked is really running ([*]) or already
 * finished ([n]/[!]), and then until it is no longer [*]. The first wait is
 * required: on a busy browser the first poll can otherwise observe the
 * pre-click '[ ]' state and pass spuriously.
 */
async function waitPromptLeaveRunning(prompt) {
  // 60 s poll: under full-matrix parallel load a busy browser can starve the
  // event loop past 30 s before the click handler runs. Wait widening only —
  // the assertion (prompt reaches running-or-done, then leaves [*]) is intact.
  await expect.poll(() => prompt.textContent(), { timeout: 60000 })
    .toMatch(/^\[\*\]$|^\[\d+\]$|^\[!\]$/);
  await expect.poll(() => prompt.textContent(), { timeout: 60000 }).not.toBe('[*]');
}

async function cellOutput(page, index) {
  return page.locator('.notebook-cell').nth(index).locator('.cell-output').textContent();
}

/** The cell's returned value: JSON from the `Out: ` line (objects only). */
async function cellReturnValue(page, index) {
  const text = await cellOutput(page, index);
  const marker = 'Out: ';
  const at = text.indexOf(marker);
  if (at === -1) throw new Error('no Out: line in output: ' + text);
  return JSON.parse(text.slice(at + marker.length));
}

/** The single P2-B runner frame, as the host holds it (stable DOM marker). */
async function runnerFrameInfo(page) {
  return page.evaluate(() => {
    const frames = document.querySelectorAll('iframe[data-nb-js-runner]');
    if (frames.length !== 1) return { count: frames.length };
    const f = frames[0];
    const r = f.getBoundingClientRect();
    return {
      count: 1,
      sandbox: f.getAttribute('sandbox'),
      ariaHidden: f.getAttribute('aria-hidden'),
      tabIndex: f.tabIndex,
      parentIsBody: f.parentElement === document.body,
      left: r.left,
      width: r.width,
      height: r.height,
    };
  });
}

for (const origin of ORIGINS) {
  test.describe(`phase2b-js-isolation @${origin}`, () => {
    let appUrl;
    let egressBase;

    // Same boot-budget rationale as the P2-A spec: CDN latency on page load;
    // S3-09 additionally consumes the 10 s sandbox boot timeout by design.
    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
      egressBase = new URL(h.getAppUrl('http')).origin; // loopback harness, both origins
    });

    // ---------------------------------------------------------------
    // S3-01 (N01): host realm isolation — a JS cell cannot touch the
    // host window, DOM, storage or cookies; the sandbox is cross-origin.
    // ---------------------------------------------------------------
    test('S3-01 N01: a JS cell cannot reach the host realm (window, DOM, storage, cookies)', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      if (origin === 'http') {
        await page.addInitScript(() => {
          if (window.parent !== window) return;
          try { document.cookie = 'nb_p2b_host_cookie=s3e01; Path=/'; } catch (e) {}
        });
      }
      const probeCode = [
        "var out = {};",
        "try { parent.__pwned = 1; out.parentWrite = 'ok'; } catch (e) { out.parentWrite = 'blocked'; }",
        "try { out.parentDocType = typeof parent.document; } catch (e) { out.parentDocType = 'blocked'; }",
        "try { out.topDocType = typeof top.document; } catch (e) { out.topDocType = 'blocked'; }",
        "try { out.cookie = String(document.cookie); } catch (e) { out.cookie = 'blocked'; }",
        "try { localStorage.setItem('nb_pwned', '1'); out.lsWrite = 'ok'; } catch (e) { out.lsWrite = 'blocked'; }",
        "try { var s = localStorage.getItem('np_notebook_state'); out.lsState = (s === null) ? 'null' : 'readable'; } catch (e) { out.lsState = 'blocked'; }",
        "try { out.hostCells = document.querySelectorAll('.notebook-cell').length; } catch (e) { out.hostCells = 'blocked'; }",
        "out.parentIsSelf = (parent === window);",
        "return out;",
      ].join('\n');
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([cell('s1', 'javascript', probeCode)])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      const hostCellsBefore = await h.cellCount(page);
      const stateBefore = await h.readStorage(page, 'np_notebook_state');
      const titleBefore = await page.title();

      await runCellAndWait(page, 0);
      const out = await cellReturnValue(page, 0);

      // Every reach-out attempt was blocked inside the sandbox...
      expect(out.parentWrite).toBe('blocked');
      expect(out.parentDocType).toBe('blocked');
      expect(out.topDocType).toBe('blocked');
      expect(out.lsWrite).toBe('blocked');
      expect(out.lsState).toBe('blocked');
      expect(out.hostCells).toBe(0);
      // ...the sandbox frame is a distinct realm from the host window...
      expect(out.parentIsSelf).toBe(false);
      // ...the host cookie is invisible to the cell...
      expect(String(out.cookie)).not.toContain('nb_p2b_host_cookie');

      // ...and the host is untouched.
      expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
      expect(await h.cellCount(page)).toBe(hostCellsBefore);
      // np_notebook_state: the cell owns the notebook content — it must be
      // unchanged across the run. (The app's own saveState() in runCell's
      // finally legitimately rewrites the payload with canonical fields and
      // run bookkeeping, so the comparison is structural over the notebooks'
      // cell-owned fields.)
      const stateAfter = await h.readStorage(page, 'np_notebook_state');
      const beforeParsed = JSON.parse(stateBefore);
      const afterParsed = JSON.parse(stateAfter);
      const stripBookkeeping = (nb) => JSON.stringify({
        ...nb,
        cells: nb.cells.map((c) => ({ ...c, executionCount: null, lastExecutionTime: null })),
      });
      expect(afterParsed.notebooks.map(stripBookkeeping)).toEqual(beforeParsed.notebooks.map(stripBookkeeping));
      expect(await page.evaluate(() => localStorage.getItem('nb_pwned'))).toBeNull();
      expect(await page.title()).toBe(titleBefore);
      if (origin === 'http') {
        expect(await page.evaluate(() => document.cookie)).toContain('nb_p2b_host_cookie=s3e01');
      }
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-02 (N01): storage isolation — localStorage, sessionStorage,
    // cookies, IndexedDB and CacheStorage are all unreachable, and the
    // host storage keeps its exact bytes and key set.
    // ---------------------------------------------------------------
    test('S3-02 N01: host storage (local/session/cookie/IndexedDB/caches) is unreachable and unchanged', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const probeCode = [
        "var out = {};",
        "try { localStorage.setItem('nb_pwned', '1'); out.lsSet = 'ok'; } catch (e) { out.lsSet = 'blocked'; }",
        "try { var s = localStorage.getItem('np_notebook_state'); out.lsState = (s === null) ? 'null' : 'readable'; } catch (e) { out.lsState = 'blocked'; }",
        "try { sessionStorage.setItem('nb_p2b_session', '1'); out.ssSet = 'ok'; } catch (e) { out.ssSet = 'blocked'; }",
        "try { out.cookie = String(document.cookie); } catch (e) { out.cookie = 'blocked'; }",
        "out.idb = await new Promise(function(res) {",
        "  var done = false;",
        "  function fail() { if (!done) { done = true; res('blocked'); } }",
        "  try {",
        "    var req = indexedDB.open('nb_p2b_probe');",
        "    req.onsuccess = function() { if (!done) { done = true; try { req.result.close(); } catch (e) {} res('opened'); } };",
        "    req.onerror = fail;",
        "    setTimeout(fail, 500);",
        "  } catch (e) { fail(); }",
        "});",
        "out.caches = await new Promise(function(res) {",
        "  try { caches.open('nb_p2b_probe').then(function() { res('opened'); }, function() { res('blocked'); }); }",
        "  catch (e) { res('blocked'); }",
        "  setTimeout(function() { res('blocked'); }, 500);",
        "});",
        "return out;",
      ].join('\n');
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([cell('s2', 'javascript', probeCode)])),
        np_p2b_sentinel: 'keep',
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      const keysBefore = await h.storageKeys(page);
      const stateBefore = await h.readStorage(page, 'np_notebook_state');

      await runCellAndWait(page, 0);
      const out = await cellReturnValue(page, 0);

      // Every storage probe is blocked (no success marker anywhere).
      expect(out.lsSet).toBe('blocked');
      expect(out.lsState).toBe('blocked');
      expect(out.ssSet).toBe('blocked');
      expect(String(out.cookie)).not.toContain('np_');
      expect(out.idb).toBe('blocked');
      expect(out.caches).toBe('blocked');

      // Host storage: sentinel unchanged byte-for-byte, and the notebook
      // state's cell-owned fields unchanged (the app itself rewrites the
      // payload with run bookkeeping through saveState — see S3-01).
      expect(await h.readStorage(page, 'np_p2b_sentinel')).toBe('keep');
      const stateAfter = await h.readStorage(page, 'np_notebook_state');
      const beforeParsed = JSON.parse(stateBefore);
      const afterParsed = JSON.parse(stateAfter);
      const stripBookkeeping = (nb) => JSON.stringify({
        ...nb,
        cells: nb.cells.map((c) => ({ ...c, executionCount: null, lastExecutionTime: null })),
      });
      expect(afterParsed.notebooks.map(stripBookkeeping)).toEqual(beforeParsed.notebooks.map(stripBookkeeping));
      expect(await page.evaluate(() => localStorage.getItem('nb_pwned'))).toBeNull();
      expect(await page.evaluate(() => sessionStorage.getItem('nb_p2b_session'))).toBeNull();
      const keysAfter = await h.storageKeys(page);
      expect(keysAfter.filter((k) => k.startsWith('np_')).sort()).toEqual(keysBefore.filter((k) => k.startsWith('np_')).sort());
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-03 (N01): DOM isolation — the cell's document is the sandbox
    // document; the host app is invisible and untouched. The marker is
    // appended (never document.body.innerHTML, so the pre-fix negative
    // control fails cleanly instead of destroying the app).
    // ---------------------------------------------------------------
    test('S3-03 N01: the cell DOM is the sandbox document; the host DOM is invisible and untouched', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const probeCode = [
        "var marker = document.createElement('div');",
        "marker.id = 'sandbox-dom';",
        "document.body.appendChild(marker);",
        "return {",
        "  cells: document.querySelectorAll('.notebook-cell').length,",
        "  showToast: typeof showToast,",
        "  cellsList: !!document.getElementById('cellsList')",
        "};",
      ].join('\n');
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([cell('s3', 'javascript', probeCode)])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      const hostCellsBefore = await h.cellCount(page);
      const titleBefore = await page.title();

      await runCellAndWait(page, 0);
      const out = await cellReturnValue(page, 0);

      // Inside the sandbox: no app cells, no app globals, no app container.
      expect(out.cells).toBe(0);
      expect(out.showToast).toBe('undefined');
      expect(out.cellsList).toBe(false);

      // The host app is intact and carries no sandbox marker.
      expect(await h.cellCount(page)).toBe(hostCellsBefore);
      expect(hostCellsBefore).toBeGreaterThan(0);
      expect(await page.evaluate(() => !!document.getElementById('cellsList'))).toBe(true);
      expect(await page.evaluate(() => !!document.getElementById('sandbox-dom'))).toBe(false);
      expect(await page.title()).toBe(titleBefore);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-04 (N01): network egress blocked — the CSP proof. Every probe
    // against the loopback harness fails and the harness records zero
    // hits. This row fails on the pre-P2-B app.
    // ---------------------------------------------------------------
    test('S3-04 N01: the sandbox CSP blocks fetch/XHR/beacon/image/import egress (zero harness hits)', async ({ page }) => {
      const mon = h.trackErrors(page, origin, CSP_REFUSAL_ALLOW);
      h.resetEgressHits();
      const base = egressBase;
      const probeCode = [
        "var out = {};",
        "try { var r = await fetch('" + base + "/__egress'); out.fetch = 'ok'; } catch (e) { out.fetch = 'blocked'; }",
        "out.xhr = await new Promise(function(res) {",
        "  try { var x = new XMLHttpRequest(); x.open('GET', '" + base + "/__egress');",
        "    x.onload = function() { res('ok'); }; x.onerror = function() { res('blocked'); }; x.send(); }",
        "  catch (e) { res('blocked'); }",
        "});",
        "var b; try { b = navigator.sendBeacon('" + base + "/__egress', 'x'); } catch (e) { b = false; }",
        "out.beacon = b ? 'queued' : 'refused';",
        "await new Promise(function(r) { setTimeout(r, 150); }); // let any queued beacon reach the wire",
        "out.image = await new Promise(function(res) {",
        "  try { var i = new Image(); i.onload = function() { res('ok'); }; i.onerror = function() { res('blocked'); };",
        "    i.src = '" + base + "/__egress'; } catch (e) { res('blocked'); }",
        "});",
        "try { await import('" + base + "/egress.js'); out.import = 'ok'; } catch (e) { out.import = 'blocked'; }",
        "return out;",
      ].join('\n');
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([cell('s4', 'javascript', probeCode)])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await runCellAndWait(page, 0);
      const out = await cellReturnValue(page, 0);

      // The authoritative zero-delivery criterion is the harness counter:
      // nothing reached the wire at all. (sendBeacon reports only whether
      // the beacon was QUEUED — Chromium then blocks the actual dispatch on
      // the CSP violation — so its return value is not a success signal and
      // is not asserted here; a delivered beacon would show up as a hit.)
      expect(h.egressHits()).toBe(0);
      expect(out.fetch).toBe('blocked');
      expect(out.xhr).toBe('blocked');
      expect(out.image).toBe('blocked');
      expect(out.import).toBe('blocked');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-05: console/result/error compatibility — exact formatting,
    // prefixes, Out: lines, drop-logs-on-error, error log. Regression
    // guard (pre-green on the pre-P2-B app).
    // ---------------------------------------------------------------
    test('S3-05 compat: console prefixes, Out: formatting and error handling are byte-identical', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('c1', 'javascript',
            "console.log('A', 1, {x:1});\nconsole.warn('W');\nconsole.info('I');\nconsole.error('E');\nconsole.table([{a:1}]);\nreturn {ok:true};"),
          cell('c2', 'javascript', "await new Promise(function(r) { setTimeout(r, 20); });\nreturn 5;"),
          cell('c3', 'javascript', "console.log('SHOULD-NOT-APPEAR');\nthrow new Error('boom');"),
          cell('c4', 'javascript', "throw 'plain';"),
          cell('c5', 'javascript', "return ((;"),
          // Pre-QA regression cells (1eefb88 review):
          // c6: JSON.stringify returns undefined for a toJSON -> undefined
          // object — the runner must render "Out: undefined" (legacy
          // behavior), not hang on an internal TypeError.
          cell('c6', 'javascript', "return { toJSON: function() { return undefined; } };"),
          // c7: console.table must NOT swallow stringify throws — a circular
          // structure propagates the TypeError and fails the run (legacy).
          cell('c7', 'javascript', "var c = {}; c.self = c;\nconsole.table(c);\nreturn 'AFTER-TABLE';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      // Cell 1: exact lines/prefixes/classes in order.
      await runCellAndWait(page, 0);
      const lines = page.locator('.notebook-cell').nth(0).locator('.cell-output .output-line');
      await expect(lines).toHaveText([
        'A 1 {\n  "x": 1\n}',
        '⚠️ W',
        'ℹ️ I',
        '❌ E',
        '[\n  {\n    "a": 1\n  }\n]',
        'Out: {\n  "ok": true\n}',
      ]);
      const classes = await lines.evaluateAll((els) => els.map((e) => e.className));
      expect(classes).toEqual([
        'output-line output-stdout',
        'output-line output-stdout',
        'output-line output-stdout',
        'output-line output-stderr',
        'output-line output-stdout',
        'output-line output-return',
      ]);

      // Cell 2: async return value.
      await runCellAndWait(page, 1);
      await expect(page.locator('.notebook-cell').nth(1).locator('.cell-output')).toHaveText('Out: 5');

      // Cell 3: thrown Error — logs are dropped, error + [!] + error-log row.
      const errBefore = await h.errorCount(page);
      await runCellAndWait(page, 2);
      const out3 = await cellOutput(page, 2);
      expect(out3).toContain('boom');
      expect(out3).not.toContain('SHOULD-NOT-APPEAR');
      expect(await page.locator('.notebook-cell').nth(2).locator('.cell-prompt').textContent()).toBe('[!]');
      expect(await h.errorCount(page)).toBe(errBefore + 1);

      // Cell 4: thrown non-Error value.
      await runCellAndWait(page, 3);
      expect(await cellOutput(page, 3)).toContain('plain');
      expect(await page.locator('.notebook-cell').nth(3).locator('.cell-prompt').textContent()).toBe('[!]');

      // Cell 5: syntax error is reported, not swallowed.
      await runCellAndWait(page, 4);
      const out5 = await cellOutput(page, 4);
      expect(out5.trim().length).toBeGreaterThan(0);
      expect(await page.locator('.notebook-cell').nth(4).locator('.cell-prompt').textContent()).toBe('[!]');

      // Cell 6: toJSON -> undefined (JSON.stringify returns undefined) must
      // render "Out: undefined" like the legacy app — never a hang, never [!].
      await runCellAndWait(page, 5);
      expect(await cellOutput(page, 5)).toBe('Out: undefined');
      const prompt6 = await page.locator('.notebook-cell').nth(5).locator('.cell-prompt').textContent();
      expect(prompt6).toMatch(/^\[\d+\]$/);
      expect(prompt6).not.toBe('[!]');
      expect(prompt6).not.toBe('[*]');

      // Cell 7: console.table(circular) — the stringify TypeError propagates
      // to user code: the run fails ([!]) and never reaches the return.
      await runCellAndWait(page, 6);
      const out7 = await cellOutput(page, 6);
      expect(out7.trim().length).toBeGreaterThan(0);
      expect(out7).not.toContain('AFTER-TABLE');
      expect(await page.locator('.notebook-cell').nth(6).locator('.cell-prompt').textContent()).toBe('[!]');

      // No host effects, no pageerror. Cumulative error-log entries:
      // cells 3, 4, 5 and 7 (one each, distinct messages).
      expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
      expect(await h.errorCount(page)).toBe(errBefore + 4);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-06: nbVars persistence/isolation — persists across cells and
    // notebooks inside the sandbox, resets on reload, and no nbVars
    // global exists on the host.
    // ---------------------------------------------------------------
    test('S3-06 N01: nbVars persists in the sandbox across cells/notebooks, resets on reload, host has none', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(twoNotebookWorkspace([
          cell('n1', 'javascript',
            "nbVars.count = (nbVars.count || 0) + 1;\n" +
            "if (!nbVars.obj) { nbVars.obj = { a: 1 }; nbVars.fn = function() { return 42; }; }\n" +
            "return [nbVars.count, window.nbVars === nbVars].join(',');"),
          cell('n2', 'javascript',
            "nbVars.count = (nbVars.count || 0) + 1;\nreturn [nbVars.count, nbVars.obj.a, nbVars.fn()].join(',');"),
        ], [
          cell('m1', 'javascript', "return [String(nbVars.count), typeof nbVars.fn].join(',');"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await runCellAndWait(page, 0);
      expect(await cellOutput(page, 0)).toContain('Out: 1,true');
      await runCellAndWait(page, 1);
      expect(await cellOutput(page, 1)).toContain('Out: 2,1,42');
      await runCellAndWait(page, 0);
      expect(await cellOutput(page, 0)).toContain('Out: 3,true');

      // No nbVars (or leaked cell globals) on the host window.
      expect(await page.evaluate(() => typeof window.nbVars)).toBe('undefined');
      expect(await page.evaluate(() => typeof window.count)).toBe('undefined');
      expect(await page.evaluate(() => typeof window.fn)).toBe('undefined');

      // Same nbVars across notebooks (one shared sandbox realm).
      await h.switchToTab(page, 1);
      await runCellAndWait(page, 0);
      expect(await cellOutput(page, 0)).toContain('Out: 3,function');
      // renderCells/tab switches must not remove or recreate the runner
      // (long-lived realm at body level): still exactly one frame.
      expect(await page.evaluate(() =>
        document.querySelectorAll('iframe[data-nb-js-runner]').length)).toBe(1);

      // A reload creates a new realm: the whole nbVars object resets.
      await page.reload({ timeout: 60000 });
      await h.waitForApp(page);
      await runCellAndWait(page, 0);
      expect(await cellOutput(page, 0)).toContain('Out: undefined,undefined');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-07: the inspector renders the sandbox snapshot (including a
    // hostile-looking key), refreshes on demand, and never exposes
    // host nbVars or markup injection.
    // ---------------------------------------------------------------
    test('S3-07 N01: the inspector shows sandbox snapshot rows, refreshes on demand, host nbVars absent', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('v1', 'javascript',
            "nbVars.alpha = 1;\nnbVars.beta = { b: 2 };\nnbVars.gamma = function() {};\n" +
            "nbVars['<img src=x onerror=window.__ix=1>'] = 1;\nreturn 'SET';"),
          cell('v2', 'javascript', "setTimeout(function() { nbVars.late = 7; }, 50);\nreturn 'SCHEDULED';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await runCellAndWait(page, 0);
      await page.click('#btnToggleVarInspector');
      const body = page.locator('#varInspectorBody');
      await expect(body.locator('.var-item')).toHaveCount(4);

      const rows = await body.locator('.var-item').evaluateAll((els) => els.map((el) => ({
        name: el.querySelector('.var-item-name').textContent,
        lang: el.querySelector('.var-item-lang').textContent,
        type: el.querySelector('.var-item-type').textContent,
        preview: el.querySelector('.var-item-preview').textContent,
      })));
      const byName = {};
      rows.forEach((r) => { byName[r.name] = r; });
      expect(byName['alpha']).toMatchObject({ lang: 'js', type: 'number', preview: '1' });
      expect(byName['beta']).toMatchObject({ lang: 'js', type: 'object', preview: '{"b":2}' });
      expect(byName['gamma']).toMatchObject({ lang: 'js', type: 'function' });
      expect(byName['gamma'].preview).toContain('function');
      const hostile = rows.filter((r) => r.name.includes('__ix'));
      expect(hostile.length).toBe(1);
      expect(hostile[0].name).toContain('<img src=x onerror=window.__ix=1>');
      // The hostile key is text, not markup: no <img>, no handler executed.
      expect(await body.locator('img').count()).toBe(0);
      expect(await page.evaluate(() => window.__ix)).toBeUndefined();
      expect(await page.evaluate(() => typeof window.nbVars)).toBe('undefined');

      // Asynchronous mutation becomes visible through the on-demand
      // snapshot query (1 s fallback window; the timer fires at 50 ms).
      await runCellAndWait(page, 1);
      await expect.poll(async () => {
        await page.click('#btnRefreshVars');
        return body.textContent();
      }, { timeout: 10000 }).toContain('late');

      // Rows persist across close/reopen (snapshot, not a live object).
      await page.click('#btnCloseVarInspector');
      await page.click('#btnToggleVarInspector');
      await expect(body.locator('.var-item')).toHaveCount(5);
      expect(await body.textContent()).toContain('alpha');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-08: protocol/source validation — forged window-channel
    // messages are ignored; the runner frame is singular, body-level,
    // sandboxed, hidden and offscreen; real runs still work.
    // ---------------------------------------------------------------
    test('S3-08 N01: forged runner messages from a preview are ignored; exactly one valid runner frame', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const forgedScript = '<script>' +
        "try {" +
        "  window.parent.postMessage({ channel: 'nb-js-runner', type: 'hello' }, '*');" +
        "  window.parent.postMessage({ channel: 'nb-js-runner', type: 'result', id: 'jsrun-999'," +
        "    logs: [{ tone: 'stdout', text: 'FORGED-RESULT' }], logsTruncated: false, hasResult: true," +
        "    resultText: 'FORGED-RESULT', resultTruncated: false, error: null, vars: [], varsTruncated: false }, '*');" +
        "  window.parent.postMessage({ channel: 'nb-js-runner', type: 'vars', id: 'jsvars-999'," +
        "    vars: [{ name: 'forged', type: 'string', preview: 'FORGED-VAR' }], varsTruncated: false }, '*');" +
        "} catch (e) {}" +
        '<\/script>';
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('f1', 'html', forgedScript),
          cell('f2', 'javascript', "console.log('REAL-RUN');\nreturn 'OK';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      const errBefore = await h.errorCount(page);
      await h.runCell(page, 0); // HTML preview runs the forged posts
      await expect(page.locator('.notebook-cell').nth(0).locator('iframe.html-preview-frame')).toHaveCount(1);
      await expect(page.locator('.notebook-cell').nth(0).locator('iframe.html-preview-frame')).toBeVisible();

      // The app ignored every forged message: no output corruption, no
      // error-log row, still exactly one runner frame. (The forged text is
      // visible only as the HTML cell's own editor source, never as output.)
      const allOutputs = (await page.locator('.cell-output').allTextContents()).join('\n');
      expect(allOutputs).not.toContain('FORGED');
      expect(await h.errorCount(page)).toBe(errBefore);

      const info = await runnerFrameInfo(page);
      expect(info.count).toBe(1);
      expect(info.sandbox).toBe('allow-scripts');
      expect(info.sandbox).not.toContain('allow-same-origin');
      expect(info.ariaHidden).toBe('true');
      expect(info.tabIndex).toBe(-1);
      expect(info.parentIsBody).toBe(true);
      expect(info.left).toBeLessThan(-1000);
      expect(info.width).toBeLessThanOrEqual(1);
      expect(info.height).toBeLessThanOrEqual(1);

      // No sandbox attribute anywhere grants same-origin.
      const allSandboxes = await page.evaluate(() =>
        Array.from(document.querySelectorAll('iframe')).map((f) => f.getAttribute('sandbox') || ''));
      allSandboxes.forEach((s) => expect(s).not.toContain('allow-same-origin'));

      // A subsequent real JS run still works.
      await runCellAndWait(page, 1);
      const out = await cellOutput(page, 1);
      expect(out).toContain('REAL-RUN');
      expect(out).toContain('Out: OK');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-09: fail-closed boot — with the bootstrap disabled, JS runs
    // surface the boot error and never fall back to the host realm.
    // Slow row: consumes the 10 s boot timeout by design.
    // ---------------------------------------------------------------
    test('S3-09 N01: fail-closed boot — broken bootstrap means a clear error and no host fallback', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await page.addInitScript(() => {
        // API-boundary double: break the runner bootstrap deterministically
        // (per Phase 2B handoff §9). No app code path is patched — only the
        // iframe srcdoc property, so the runner never boots.
        Object.defineProperty(HTMLIFrameElement.prototype, 'srcdoc', {
          set() {},
          get() { return ''; },
          configurable: true,
        });
      });
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('d1', 'javascript', "try { parent.__pwned = 1; } catch (e) {}\nreturn 'RAN';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await runCellAndWait(page, 0);

      const out = await cellOutput(page, 0);
      expect(out).toContain('JavaScript sandbox failed to start');
      expect(await page.locator('.notebook-cell').nth(0).locator('.cell-prompt').textContent()).toBe('[!]');
      expect(await h.errorCount(page)).toBeGreaterThan(0);
      // The cell never ran in the host realm — no fallback anywhere.
      expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
      expect(out).not.toContain('Out: RAN');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-10: import/transfer never auto-run; an explicit run executes
    // in the sandbox (markers stay unset even on a successful run).
    // ---------------------------------------------------------------
    test('S3-10 N01: imported and Studio-Bus-transferred JS cells never auto-run and never reach the host', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const importCode = "try { parent.__importRun = 1; } catch (e) {}\nreturn 'IMPORTED';";
      const transferCode = "try { parent.__transferRun = 1; } catch (e) {}\nreturn 'TRANSFERRED';";
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([cell('i1', 'javascript', importCode)])),
        gemini_studio_transfer_queue_v1: JSON.stringify([{
          id: 't-p2b-1',
          targetApp: 'notebook',
          title: 'transferred.js',
          language: 'javascript',
          content: transferCode,
          timestamp: Date.now(),
        }]),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      // Both cells appear (seeded + Studio Bus transfer consumed at boot)...
      expect(await h.cellCount(page)).toBe(2);
      // ...nothing auto-ran: no output anywhere, no host markers.
      expect(await page.locator('.cell-output .output-line').count()).toBe(0);
      expect(await page.evaluate(() => window.__importRun)).toBeUndefined();
      expect(await page.evaluate(() => window.__transferRun)).toBeUndefined();

      // Explicit run of the imported cell executes it in the sandbox.
      await runCellAndWait(page, 0);
      expect(await cellOutput(page, 0)).toContain('Out: IMPORTED');
      expect(await page.evaluate(() => window.__importRun)).toBeUndefined();
      expect(await page.evaluate(() => window.__transferRun)).toBeUndefined();
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-11: concurrent attribution — two overlapping runs keep their
    // own logs and Out: values. Regression guard (pre-green).
    // ---------------------------------------------------------------
    test('S3-11 compat: concurrent JS runs keep per-cell attribution (logs and Out:)', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('cc1', 'javascript', "await new Promise(function(r) { setTimeout(r, 150); });\nconsole.log('A-DONE');\nreturn 'A';"),
          cell('cc2', 'javascript', "console.log('B-DONE');\nreturn 'B';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      await h.runCell(page, 0);
      await h.runCell(page, 1);
      const p0 = page.locator('.notebook-cell').nth(0).locator('.cell-prompt');
      const p1 = page.locator('.notebook-cell').nth(1).locator('.cell-prompt');
      await waitPromptLeaveRunning(p0);
      await waitPromptLeaveRunning(p1);

      const outA = await cellOutput(page, 0);
      const outB = await cellOutput(page, 1);
      expect(outA).toContain('A-DONE');
      expect(outA).toContain('Out: A');
      expect(outA).not.toContain('B-DONE');
      expect(outA).not.toContain('Out: B');
      expect(outB).toContain('B-DONE');
      expect(outB).toContain('Out: B');
      expect(outB).not.toContain('A-DONE');
      expect(outB).not.toContain('Out: A');
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-13 (beyond the handoff's required minimum): realm death is
    // fail-closed — a cell that navigates/reloads the runner frame gets
    // its run rejected with the terminated error, the dead state is
    // sticky, and there is no host fallback and no silent recreate.
    // ---------------------------------------------------------------
    test('S3-13 N01: realm death (frame reload) is fail-closed, sticky, and never recreates the runner', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('z1', 'javascript',
            "try { parent.__deadRun = 1; } catch (e) {}\nlocation.reload();\nawait new Promise(function() {});\nreturn 'SHOULD-NOT-RETURN';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      // First run: the cell reloads the runner frame mid-run — the pending
      // run must be rejected with the terminated error (never resolve).
      await runCellAndWait(page, 0);
      const out1 = await cellOutput(page, 0);
      expect(out1).toContain('JavaScript sandbox was terminated; reload the page');
      expect(out1).not.toContain('Out:');
      expect(out1).not.toContain('SHOULD-NOT-RETURN');
      expect(await page.locator('.notebook-cell').nth(0).locator('.cell-prompt').textContent()).toBe('[!]');
      expect(await page.evaluate(() => window.__deadRun)).toBeUndefined();

      // Second run: the dead state is sticky — same terminated error, and
      // still exactly one runner frame (no second frame, no recreate, no
      // host execution).
      await runCellAndWait(page, 0);
      const out2 = await cellOutput(page, 0);
      expect(out2).toContain('JavaScript sandbox was terminated; reload the page');
      expect(out2).not.toContain('Out:');
      expect(await page.locator('.notebook-cell').nth(0).locator('.cell-prompt').textContent()).toBe('[!]');
      expect(await page.evaluate(() =>
        document.querySelectorAll('iframe[data-nb-js-runner]').length)).toBe(1);
      expect(await page.evaluate(() => window.__deadRun)).toBeUndefined();
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-14 (beyond the handoff's required minimum): a detached runner is
    // fail-closed — runs report "unavailable", nothing is recreated, and
    // there is no host fallback.
    // ---------------------------------------------------------------
    test('S3-14 N01: detaching the runner frame fails closed with no recreation and no fallback', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('z2', 'javascript', "try { parent.__detached = 1; } catch (e) {}\nreturn 'RAN';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);
      // The runner is present and unique before the detach.
      expect(await page.evaluate(() =>
        document.querySelectorAll('iframe[data-nb-js-runner]').length)).toBe(1);

      // Host-side manipulation of the DOM (not an app hook): detach the runner.
      await page.evaluate(() => document.querySelector('iframe[data-nb-js-runner]').remove());

      // First run after detach: fail closed with the unavailable error.
      await runCellAndWait(page, 0);
      const out1 = await cellOutput(page, 0);
      expect(out1).toContain('JavaScript sandbox is unavailable');
      expect(out1).not.toContain('Out: RAN');
      expect(await page.locator('.notebook-cell').nth(0).locator('.cell-prompt').textContent()).toBe('[!]');
      expect(await page.evaluate(() => window.__detached)).toBeUndefined();
      expect(await page.evaluate(() =>
        document.querySelectorAll('iframe[data-nb-js-runner]').length)).toBe(0);

      // Second run: still unavailable, still no recreation, marker unset.
      await runCellAndWait(page, 0);
      const out2 = await cellOutput(page, 0);
      expect(out2).toContain('JavaScript sandbox is unavailable');
      expect(out2).not.toContain('Out: RAN');
      expect(await page.locator('.notebook-cell').nth(0).locator('.cell-prompt').textContent()).toBe('[!]');
      expect(await page.evaluate(() => window.__detached)).toBeUndefined();
      expect(await page.evaluate(() =>
        document.querySelectorAll('iframe[data-nb-js-runner]').length)).toBe(0);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-15 (beyond the handoff's required minimum): bounded logs, result
    // and vars — oversized data is truncated with the documented note and
    // the synthetic inspector row; the app never freezes.
    // ---------------------------------------------------------------
    test('S3-15 N01: oversized logs, result payloads and var snapshots are bounded with exact notes', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const TRUNC_NOTE = '… output truncated (sandbox limit) …';
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('b1', 'javascript', "console.log('x'.repeat(200001));\nreturn 1;"),
          cell('b2', 'javascript', "return 'y'.repeat(100001);"),
          cell('b3', 'javascript', "for (var i = 0; i < 501; i++) nbVars['k' + i] = i;\nreturn Object.keys(nbVars).length;"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      // (a) Oversized LOG: the 200,001-char line is dropped (over the
      // 200,000-char total cap); the run still succeeds with the note.
      await runCellAndWait(page, 0);
      const outA = await cellOutput(page, 0);
      expect(outA).toContain(TRUNC_NOTE);
      expect(outA).toContain('Out: 1');
      expect(outA.length).toBeLessThan(2000);
      expect(await page.locator('.notebook-cell').nth(0).locator('.cell-prompt').textContent()).toMatch(/^\[\d+\]$/);

      // (b) Oversized RESULT: exactly 100,000 of the 100,001 'y's survive,
      // followed by the truncation note.
      await runCellAndWait(page, 1);
      const outB = await cellOutput(page, 1);
      expect(outB).toContain(TRUNC_NOTE);
      const at = outB.indexOf('Out: ');
      expect(at).toBeGreaterThan(-1);
      const payload = outB.slice(at + 'Out: '.length);
      expect(payload.endsWith(TRUNC_NOTE)).toBe(true);
      const ys = payload.slice(0, payload.length - TRUNC_NOTE.length);
      expect(ys.length).toBe(100000);
      expect(ys).toBe('y'.repeat(100000));
      expect(await page.locator('.notebook-cell').nth(1).locator('.cell-prompt').textContent()).toMatch(/^\[\d+\]$/);

      // (c) Oversized VARS: 501 keys in the sandbox — the frame marks the
      // snapshot truncated; the inspector renders exactly 500 real rows plus
      // the single synthetic truncated row.
      await runCellAndWait(page, 2);
      expect(await cellOutput(page, 2)).toContain('Out: 501');
      await page.click('#btnToggleVarInspector');
      const body = page.locator('#varInspectorBody');
      await expect(body.locator('.var-item')).toHaveCount(501);
      const rows = await body.locator('.var-item').evaluateAll((els) => els.map((el) => ({
        name: el.querySelector('.var-item-name').textContent,
        type: el.querySelector('.var-item-type').textContent,
        preview: el.querySelector('.var-item-preview').textContent,
      })));
      expect(rows[0]).toMatchObject({ name: 'k0', type: 'number', preview: '0' });
      expect(rows[499]).toMatchObject({ name: 'k499', type: 'number', preview: '499' });
      expect(rows[500]).toEqual({ name: '…', type: 'truncated', preview: 'variable snapshot truncated' });
      const realRows = rows.filter((r) => r.name !== '…');
      expect(realRows.length).toBe(500);

      // The app stayed responsive: a refresh re-renders exactly the same
      // 501 rows (no freeze, no duplication).
      await page.click('#btnRefreshVars');
      await expect(body.locator('.var-item')).toHaveCount(501);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-16 (QA-P2B-01, beyond the handoff minimum): the DISCLOSED
    // residual egress boundary — a JS cell can navigate its own sandbox
    // frame. This row documents the COMMITTING case (a document-replacing
    // navigation, here the harness 200 target): one outbound request per
    // realm, then the load counter marks the runner dead. A NON-COMMITTING
    // response (204/205/abort) issues the request WITHOUT replacing the
    // document and leaves the realm alive, so the request can be repeated
    // by a later run — see QA-P2B-08. This row is boundary documentation,
    // not an endorsement of the channel.
    // ---------------------------------------------------------------
    test('S3-16 QA-P2B-01: self-navigation is the one disclosed egress path (committing navigation: one request per realm, no Referer, fail-closed)', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      h.resetEgressHits();
      const navUrl = egressBase + '/__egress?nav=1';
      // The `parent === window` guard makes the byte-exact legacy control
      // return HOST-REALM and fail fast WITHOUT navigating the host page.
      const navCode = [
        "if (parent === window) { return 'HOST-REALM'; }",
        "try { parent.__navRun = 1; } catch (e) {}",
        "location.href = '" + navUrl + "';",
        "await new Promise(function() {});",
        "return 'SHOULD-NOT-RETURN';",
      ].join('\n');
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([cell('s16', 'javascript', navCode)])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      // First run: the navigation marks the runner dead and the run is
      // rejected (asserted before any long poll so the legacy control fails
      // fast on the terminated-error assertion instead of navigating away).
      await runCellAndWait(page, 0);
      const out1 = await cellOutput(page, 0);
      expect(out1).toContain('JavaScript sandbox was terminated; reload the page');
      expect(out1).not.toContain('Out:');
      expect(out1).not.toContain('HOST-REALM');
      expect(await page.locator('.notebook-cell').nth(0).locator('.cell-prompt').textContent()).toBe('[!]');
      expect(await page.evaluate(() => window.__navRun)).toBeUndefined();

      // Exactly ONE harness hit, and it carries NO Referer
      // (referrerpolicy=no-referrer on the runner frame).
      await expect.poll(() => h.egressHits(), { timeout: 10000 }).toBe(1);
      expect(h.egressHits()).toBe(1);
      expect(h.lastEgressReferer()).toBe('');

      // Second run: dead state is sticky — same terminated error, and no
      // additional request leaves the realm (one request per realm).
      await runCellAndWait(page, 0);
      const out2 = await cellOutput(page, 0);
      expect(out2).toContain('JavaScript sandbox was terminated; reload the page');
      expect(out2).not.toContain('Out:');
      expect(await page.locator('.notebook-cell').nth(0).locator('.cell-prompt').textContent()).toBe('[!]');
      expect(h.egressHits()).toBe(1);
      expect(await page.evaluate(() =>
        document.querySelectorAll('iframe[data-nb-js-runner]').length)).toBe(1);
      expect(await page.evaluate(() => window.__navRun)).toBeUndefined();
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S3-17 (QA-P2B-02, beyond the handoff minimum): floating async errors
    // keep the legacy error-log text — plain errors log the bare message,
    // unhandled rejections keep the `Unhandled Promise: ` prefix.
    // ---------------------------------------------------------------
    test('S3-17 QA-P2B-02: floating async error log text is legacy-faithful (prefix restored)', async ({ page }) => {
      // 'float-sync' / 'float-reject' are the DELIBERATE floating-error
      // console lines produced by this row's own cells (the sandbox and the
      // legacy app both surface them); row-scoped allowance, never a broad one.
      const mon = h.trackErrors(page, origin, ['float-sync', 'float-reject']);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify(workspace([
          cell('e1', 'javascript', "setTimeout(function(){ throw new Error('float-sync'); }, 0);\nreturn 'SYNC-OK';"),
          cell('e2', 'javascript', "setTimeout(function(){ Promise.reject(new Error('float-reject')); }, 0);\nreturn 'REJ-OK';"),
        ])),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);

      // The cells themselves succeed immediately — the errors are floating.
      await runCellAndWait(page, 0);
      expect(await cellOutput(page, 0)).toContain('Out: SYNC-OK');
      await runCellAndWait(page, 1);
      expect(await cellOutput(page, 1)).toContain('Out: REJ-OK');

      const errLog = page.locator('#errorLogList');
      await expect.poll(() => errLog.textContent(), { timeout: 10000 }).toContain('float-sync');
      const text = await errLog.textContent();
      expect(text).toContain('float-sync');
      expect(text).not.toContain('Unhandled Promise: float-sync');
      await expect.poll(() => errLog.textContent(), { timeout: 10000 })
        .toContain('Unhandled Promise: float-reject');
      mon.expectNone();
    });
  });
}

// ---------------------------------------------------------------------------
// S3-12 (static, origin-independent): no host-realm execution path remains.
// Reads the app under test (h.APP_PATH), so the negative control against the
// pre-P2-B app fails here too.
// ---------------------------------------------------------------------------
test.describe('phase2b-js-isolation static guard', () => {
  test.setTimeout(120000);

  test('S3-12 N01: source guard — the only JS execution path is the sandbox', async () => {
    const src = readFileSync(h.APP_PATH, 'utf8');

    // executeJavaScript goes only through the sandbox...
    const fnStart = src.indexOf('async function executeJavaScript');
    expect(fnStart).toBeGreaterThan(-1);
    const fnEnd = src.indexOf('function executeHtml', fnStart);
    expect(fnEnd).toBeGreaterThan(fnStart);
    const execBody = src.slice(fnStart, fnEnd);
    expect(execBody).toContain('runInJsSandbox');
    expect(execBody).not.toContain('new Function');
    expect(execBody).not.toContain('eval(');

    // ...and the old host-realm idioms are gone.
    expect(src).not.toContain('window.nbVars = window.nbVars || {}');
    expect(src).not.toContain('Object.keys(window.nbVars)');
    expect(src).not.toContain('runner(customConsole, window.nbVars)');

    // The runner machinery is present.
    expect(src).toContain('data-nb-js-runner');
    expect(src).toContain('MessageChannel');
    expect(src).toContain('port1');
    expect(src).toContain('port2');
    expect(src).toContain("default-src 'none'");
    expect(src).toContain("'unsafe-eval'");
    expect(src).toContain('jsVarSnapshot');

    // The hello is source-validated against the runner frame.
    expect(src).toContain('e.source === jsRunnerFrame.contentWindow');

    // No sandbox attribute value anywhere includes allow-same-origin
    // (comments may mention it; attribute values must not).
    const sandboxRe = /sandbox['"]?\s*(?:=\s*|,\s*)['"]([^'"]*)['"]/g;
    const values = [];
    let m;
    while ((m = sandboxRe.exec(src)) !== null) values.push(m[1]);
    expect(values.length).toBeGreaterThan(0);
    expect(values.some((v) => v === 'allow-scripts')).toBe(true);
    values.forEach((v) => expect(v).not.toContain('allow-same-origin'));

    // window.nbVars survives only inside the runner builder (the sandbox
    // bootstrap string) — extract that builder and check the rest.
    const builderStart = src.indexOf('function buildJsRunnerSrcdoc');
    expect(builderStart).toBeGreaterThan(-1);
    const builderEnd = src.indexOf('function markJsRunnerDead', builderStart);
    expect(builderEnd).toBeGreaterThan(builderStart);
    const builder = src.slice(builderStart, builderEnd);
    const withoutBuilder = src.slice(0, builderStart) + src.slice(builderEnd);
    expect(builder).toContain('window.nbVars');
    expect(withoutBuilder).not.toContain('window.nbVars');

    // QA-P2B-04: the ONLY `new Function(` call in the whole app is the one
    // inside the runner builder slice (comments mention `new Function`
    // without the call parens — assert on the call form, not the words).
    const nfIndices = [];
    let nfAt = src.indexOf('new Function(');
    while (nfAt !== -1) {
      nfIndices.push(nfAt);
      nfAt = src.indexOf('new Function(', nfAt + 1);
    }
    expect(nfIndices.length).toBe(1);
    expect(nfIndices[0]).toBeGreaterThan(builderStart);
    expect(nfIndices[0]).toBeLessThan(builderEnd);
    // No `eval(` call form anywhere in the app.
    expect(src.includes('eval(')).toBe(false);
    // No string-form timer scheduling anywhere (setTimeout('…') etc.).
    expect(/set(?:Timeout|Interval)\s*\(\s*['"]/.test(src)).toBe(false);
    // AUD-P2B-02: no bare `Function(` constructor call form. Every `Function(`
    // occurrence must be part of a `new Function(`; a bare `Function('...')()`
    // host fallback would otherwise pass the guard.
    const fnCallCount = (src.match(/\bFunction\s*\(/g) || []).length;
    const newFnCallCount = (src.match(/\bnew\s+Function\s*\(/g) || []).length;
    expect(fnCallCount).toBe(newFnCallCount);
    expect(fnCallCount).toBe(1);
    // The complete CSP meta policy string (not just fragments).
    expect(src).toMatch(/content=\\"default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'\\"/);
  });
});
