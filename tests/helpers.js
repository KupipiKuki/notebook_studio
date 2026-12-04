// Phase 1 shared test helpers.
//
// API-boundary doubles used in this suite (labeled per the Phase 1 brief):
//   - Native File System Access picker/writable doubles (save/open)
//   - localStorage quota denial double
// All other interactions drive the real application UI.

import { pathToFileURL, fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer } from 'node:http';
import { readFileSync, readFile as fsReadFileCb } from 'node:fs';
import { promisify } from 'node:util';

const fsReadFile = promisify(fsReadFileCb);
const here = path.dirname(fileURLToPath(import.meta.url));
// Test-only override (Phase 2 handoff §0/§8.4): NB_APP_PATH points the whole
// suite (file URL + HTTP server) at a different app file — used by the
// negative control to run the Phase 2 spec against the pre-change app
// without editing the working tree. Default: the current app (unchanged).
const APP_PATH = process.env.NB_APP_PATH
  ? path.resolve(process.env.NB_APP_PATH)
  : path.resolve(here, '..', 'scripts', 'notebook-studio.html');
const BASELINE_PATH = path.resolve(here, 'fixtures', 'rollback-baseline.html');

// QA-P2A-06: the override redirects the WHOLE suite (every spec, both
// origins), so it must never be silent. Without the variable nothing is
// logged and the default (the committed app) is used, unchanged.
if (process.env.NB_APP_PATH) {
  console.warn('[nb-test-helpers] NB_APP_PATH override ACTIVE — every spec in this run targets: ' + APP_PATH);
}

export const APP_FILE_URL = pathToFileURL(APP_PATH).href;
export { APP_PATH };

let httpServer = null;

export async function startHttpServer() {
  if (httpServer) return;
  const appBytes = readFileSync(APP_PATH);
  const baselineBytes = readFileSync(BASELINE_PATH); // pristine 8321e8c app (rollback fixture)
  httpServer = createServer((req, res) => {
    const url = req.url || '';
    // -----------------------------------------------------------------------
    // P2-B egress-probe routes (test infrastructure ONLY — not an app
    // dependency). Checked BEFORE the default app response so the S3-04
    // sandbox egress probes can never fall through to the app HTML. A
    // per-worker counter records any request that actually reaches the
    // harness; CORS-open + no-store so a browser-side outcome reflects only
    // the browser's own policy (CSP), never a harness CORS rejection.
    // -----------------------------------------------------------------------
    if (url.startsWith('/__egress')) {
      egressHitsCount++;
      lastEgressRefererValue = req.headers.referer || '';
      if (url.includes('nav=1')) {
        // S3-16 navigation variant: a NAVIGABLE 200 document. (A 204 response
        // never replaces the frame document, so no load event would fire and
        // the S3-13/S3-16 realm-death detection could not trigger.) The hit
        // and its Referer are recorded above, exactly like the probe route.
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        });
        res.end('<!DOCTYPE html><html><body>egress-nav-target</body></html>');
        return;
      }
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Cache-Control': 'no-store',
      });
      res.end();
      return;
    }
    if (url.startsWith('/egress.js')) {
      egressHitsCount++;
      lastEgressRefererValue = req.headers.referer || '';
      res.writeHead(200, {
        'content-type': 'application/javascript; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      });
      res.end('// P2-B egress-probe route (test harness only).\n');
      return;
    }
    if (url.startsWith('/baseline')) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end(baselineBytes);
      return;
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(appBytes);
  });
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
}

// ---------------------------------------------------------------------------
// P2-B egress counter (test infrastructure). `fullyParallel` runs one helpers
// module instance per Playwright worker process, so this module-level counter
// is naturally per-worker. Used only by the S3-04/S3-16 rows.
// ---------------------------------------------------------------------------
let egressHitsCount = 0;
let lastEgressRefererValue = null;

/** Number of egress-probe requests that reached this worker's harness. */
export function egressHits() {
  return egressHitsCount;
}

/**
 * The Referer header of the most recent egress hit ('' when the request
 * carried none — the S3-16 no-Referer assertion). Harness-only; reset with
 * the counter.
 */
export function lastEgressReferer() {
  return lastEgressRefererValue;
}

/** Reset the per-worker egress counter (called at the start of S3-04/S3-16). */
export function resetEgressHits() {
  egressHitsCount = 0;
  lastEgressRefererValue = null;
}

export function getAppUrl(originKind) {
  if (originKind === 'http') {
    const addr = httpServer.address();
    return `http://127.0.0.1:${addr.port}/scripts/notebook-studio.html`;
  }
  return APP_FILE_URL;
}

/** Baseline (8321e8c) app over HTTP — used only by the rollback compatibility test. */
export function baselineHttpUrl() {
  const addr = httpServer.address();
  return `http://127.0.0.1:${addr.port}/baseline.html`;
}


// ---------------------------------------------------------------------------
// Console / pageerror tracking. Every test asserts no unexpected errors.
// ---------------------------------------------------------------------------
export function trackErrors(page, originKind, extraAllow = []) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e && e.message ? e.message : String(e))));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push('console.error: ' + m.text());
  });
  return {
    all: () => errors.slice(),
    expectNone() {
      // A missing favicon is environmental noise on the HTTP origin, not an app error.
      const allow = originKind === 'http' ? ['favicon'] : [];
      // Additive per-test allowance (Phase 2): broken-resource console noise
      // from deliberately broken src attributes inside sandboxed previews
      // (e.g. <img src=x>), never app errors.
      const unexpected = errors.filter((e) =>
        !allow.some((a) => e.includes(a)) && !extraAllow.some((a) => e.includes(a)));
      if (unexpected.length) {
        throw new Error('Unexpected page errors:\n' + unexpected.join('\n'));
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Storage seeding. Seeds once: the app owns the key after first load, and a
// reload must NOT re-seed. Never clears or rewrites storage afterwards.
// ---------------------------------------------------------------------------
export async function seedStorage(page, entries) {
  await page.addInitScript((kv) => {
    // Only the top document: Playwright init scripts also run inside every
    // frame, and the Phase 2 sandboxed preview iframes (opaque origin, no
    // allow-same-origin) must not touch localStorage (it throws there).
    if (window.parent !== window) return;
    for (const [key, value] of Object.entries(kv)) {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    }
  }, entries);
}

// ---------------------------------------------------------------------------
// Synthetic workspace fixtures
// ---------------------------------------------------------------------------
export function fixtureWorkspace() {
  return {
    activeId: 'nbA',
    notebooks: [
      {
        id: 'nbA',
        name: 'alpha.nb',
        cells: [
          { id: 'cA1', type: 'markdown', language: 'markdown', content: '# Alpha\n\nAlpha doc.', executionCount: null },
          { id: 'cA2', type: 'code', language: 'javascript', content: '// alpha js\nconst a = 1;', executionCount: null },
        ],
      },
      {
        id: 'nbB',
        name: 'beta.nb',
        cells: [
          { id: 'cB1', type: 'code', language: 'python', content: '# beta py\nprint("hi")', executionCount: null },
        ],
      },
    ],
  };
}

export function soloWorkspace() {
  return {
    activeId: 'nbS',
    notebooks: [
      {
        id: 'nbS',
        name: 'solo.nb',
        cells: [
          { id: 'cS1', type: 'markdown', language: 'markdown', content: '# Solo\n\nSolo doc.', executionCount: null },
          { id: 'cS2', type: 'code', language: 'javascript', content: '// solo js\nreturn 1+1;', executionCount: null },
        ],
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// Page interaction helpers
// ---------------------------------------------------------------------------
export async function waitForApp(page) {
  // QA-P2A-04 class, P2-B stability note: under full-matrix parallel load the
  // CDN-hosted CodeMirror/js-yaml/marked/DOMPurify can exceed 30 s — the same
  // boot-budget flake class the page.goto timeout already tolerates (60 s).
  // Wait widening only; no assertion is affected.
  await page.waitForSelector('.notebook-cell .CodeMirror', { state: 'visible', timeout: 60000 });
}

export async function cellCount(page) {
  return page.locator('.notebook-cell').count();
}

export async function tabCount(page) {
  return page.locator('.tab-item').count();
}

export async function activeTabName(page) {
  return page.locator('.tab-item.active .tab-name').textContent();
}

export async function tabNames(page) {
  return page.locator('.tab-item .tab-name').allTextContents();
}

export async function switchToTab(page, index) {
  await page.locator('.tab-item').nth(index).click();
  await page.waitForTimeout(120); // allow renderCells to rebuild editors
}

export async function closeTab(page, index) {
  await page.locator('.tab-item').nth(index).locator('.tab-close').click();
}

/** Real keyboard editing: click into the CodeMirror editor, select all, type. */
export async function editCell(page, cellIndex, text) {
  await page.locator('.notebook-cell').nth(cellIndex).locator('.CodeMirror').click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(text);
}

export async function getCellContent(page, cellIndex) {
  return page.evaluate((idx) => {
    const card = document.querySelectorAll('.notebook-cell')[idx];
    return card.querySelector('.CodeMirror').CodeMirror.getValue();
  }, cellIndex);
}

export async function cellLanguage(page, cellIndex) {
  return page.locator('.notebook-cell').nth(cellIndex).locator('.cell-lang-select').inputValue();
}

export async function readStatus(page) {
  return page.locator('#saveStatusText').textContent();
}

export async function readToast(page) {
  return page.locator('#toastMessage').textContent();
}

export async function readStorage(page, key) {
  return page.evaluate((k) => localStorage.getItem(k), key);
}

export async function storageKeys(page) {
  return page.evaluate(() => Object.keys(localStorage).sort());
}

export async function errorCount(page) {
  return page.evaluate(() => {
    const el = document.getElementById('statusErrorText');
    const m = /^(\d+)/.exec(el.textContent || '');
    return m ? Number(m[1]) : 0;
  });
}

/** Run a cell with the real run button. */
export async function runCell(page, cellIndex) {
  await page.locator('.notebook-cell').nth(cellIndex).locator('.cell-run-btn').click();
}

/** Open the command palette and execute the first command matching `query`. */
export async function runPaletteCommand(page, query) {
  await page.keyboard.press('F1');
  await page.waitForSelector('#commandPaletteModal.show');
  await page.fill('#cmdPaletteInput', query);
  await page.waitForTimeout(80);
  await page.keyboard.press('Enter');
  await page.waitForSelector('#commandPaletteModal', { state: 'visible', timeout: 5000 }).catch(() => {});
}

// ---------------------------------------------------------------------------
// Dialogs + downloads
// ---------------------------------------------------------------------------
export function armDialog(page, action) {
  const log = [];
  page.on('dialog', async (d) => {
    log.push(d.message());
    if (action === 'accept') await d.accept();
    else await d.dismiss();
  });
  return log;
}

export function trackDownloads(page) {
  const list = [];
  page.on('download', (d) => list.push(d));
  return list;
}

export async function captureDownload(page, trigger) {
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), trigger()]);
  const bytes = await fsReadFile(await download.path());
  return {
    name: download.suggestedFilename(),
    bytes: bytes.toString('utf8'),
    rawLength: bytes.length,
  };
}

/** Read the bytes of an already-captured download object. */
export async function readDownloadBytes(download) {
  const bytes = await fsReadFile(await download.path());
  return bytes.toString('utf8');
}

export async function waitForTimeoutMs(page, ms) {
  await page.waitForTimeout(ms);
}

// ---------------------------------------------------------------------------
// API-boundary double: File System Access save picker + writable (labeled).
// mode: 'ok' | 'cancel' (picker AbortError) | 'fail' (write failure)
// ---------------------------------------------------------------------------
export const SAVE_DOUBLE_SCRIPT = `
  // API-boundary double (File System Access picker/writable) — labeled per Phase 1 rules.
  window.__nbTest = { pickerCalls: 0, writableChunks: [], mode: 'ok', closeCalled: false };
  window.showSaveFilePicker = async function(opts) {
    window.__nbTest.pickerCalls++;
    window.__nbTest.suggestedName = opts && opts.suggestedName;
    if (window.__nbTest.mode === 'cancel') {
      const e = new Error('user cancelled the picker');
      e.name = 'AbortError';
      throw e;
    }
    return {
      name: 'chosen.nb',
      createWritable: async function() {
        const chunks = window.__nbTest.writableChunks;
        return {
          write: async function(data) { chunks.push(String(data)); },
          close: async function() {
            window.__nbTest.closeCalled = true;
            if (window.__nbTest.holdClose) await window.__nbTest.holdClose.promise;
            if (window.__nbTest.mode === 'fail') {
              const e = new Error('disk write failed');
              throw e;
            }
          },
        };
      },
    };
  };
`;

/** Install the save double and optionally arm the close-hold before app boot. */
export async function installSaveDouble(page) {
  await page.addInitScript(SAVE_DOUBLE_SCRIPT);
}

export async function holdNativeClose(page) {
  await page.evaluate(() => {
    let resolve;
    const promise = new Promise((r) => { resolve = r; });
    window.__nbTest.holdClose = { promise, resolve };
  });
}

export async function releaseNativeClose(page) {
  await page.evaluate(() => {
    if (window.__nbTest && window.__nbTest.holdClose) {
      window.__nbTest.holdClose.resolve();
      window.__nbTest.holdClose = null;
    }
  });
}

// ---------------------------------------------------------------------------
// API-boundary double: File System Access open picker (labeled).
// Set contents/name, then click the real Open button.
// ---------------------------------------------------------------------------
export const OPEN_DOUBLE_SCRIPT = `
  // API-boundary double (File System Access open picker) — labeled per Phase 1 rules.
  window.__nbTestOpen = { calls: 0, name: 'fixture.nb', contents: '' };
  window.showOpenFilePicker = async function() {
    window.__nbTestOpen.calls++;
    const file = new File([window.__nbTestOpen.contents], window.__nbTestOpen.name, { type: 'application/json' });
    return [{ name: file.name, getFile: async () => file }];
  };
`;

export async function installOpenDouble(page) {
  await page.addInitScript(OPEN_DOUBLE_SCRIPT);
}

// ---------------------------------------------------------------------------
// API-boundary double: localStorage quota denial for np_notebook_state (labeled).
// ---------------------------------------------------------------------------
export const QUOTA_DOUBLE_SCRIPT = `
  // API-boundary double (localStorage quota denial) — labeled per Phase 1 rules.
  const origSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'np_notebook_state') {
      const e = new Error('setItem quota exceeded for np_notebook_state');
      e.name = 'QuotaExceededError';
      throw e;
    }
    return origSetItem.call(this, key, value);
  };
`;

export async function installQuotaDouble(page) {
  await page.addInitScript(QUOTA_DOUBLE_SCRIPT);
}

// ---------------------------------------------------------------------------
// API-boundary double: localStorage write denial for the recovery key
// np_notebook_state_recovery (labeled). np_notebook_state stays writable.
// ---------------------------------------------------------------------------
export const RECOVERY_QUOTA_DOUBLE_SCRIPT = `
  // API-boundary double (localStorage write denial, recovery key) — labeled per Phase 1 rules.
  const origSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'np_notebook_state_recovery') {
      const e = new Error('setItem quota exceeded for np_notebook_state_recovery');
      e.name = 'QuotaExceededError';
      throw e;
    }
    return origSetItem.call(this, key, value);
  };
`;

export async function installRecoveryQuotaDouble(page) {
  await page.addInitScript(RECOVERY_QUOTA_DOUBLE_SCRIPT);
}

// ---------------------------------------------------------------------------
// API-boundary double: suppress the native save picker entirely so the
// toolbar Save exercises the download-fallback path (labeled).
// ---------------------------------------------------------------------------
export const NO_PICKER_SCRIPT = `
  // API-boundary double (remove File System Access API) — labeled per Phase 1 rules.
  try { delete window.showSaveFilePicker; } catch (e) {}
  try { delete window.showOpenFilePicker; } catch (e) {}
`;

export async function installNoPicker(page) {
  await page.addInitScript(NO_PICKER_SCRIPT);
}

export const AUTOSAVE_WAIT_MS = 950;

// ---------------------------------------------------------------------------
// API-boundary double: SQL engine (sql.js) — labeled per Phase 2 handoff §0/§7.
// This is a RENDERER-PATH TEST DOUBLE ONLY: it fakes window.initSqlJs so the
// SQL executor's renderer path (table block production/restore) can run
// without the CDN. It does not replace real UI interaction — the cell is run
// with the real run button and asserted through the real DOM.
// ---------------------------------------------------------------------------
export async function installSqlDouble(page, config) {
  const cfg = config || {};
  await page.route('**/sql-wasm.js', (route) => route.fulfill({
    status: 200,
    contentType: 'application/javascript; charset=utf-8',
    body: `
// API-boundary double (sql.js engine) — labeled per Phase 2/P3-E rules.
window.__sqlDouble = {
  queries: [], closed: 0, state: { hasTable: false },
  scope: ${cfg.scope ? 'true' : 'false'}, rows: ${JSON.stringify(cfg.rows || null)}
};
window.initSqlJs = function() {
  return Promise.resolve({
    Database: function() {
      this.exec = function(sql) {
        var src = String(sql);
        window.__sqlDouble.queries.push(src);
        if (window.__sqlDouble.scope) {
          if (/CREATE\\s+TABLE/i.test(src)) window.__sqlDouble.state.hasTable = true;
          if (/DROP/i.test(src)) window.__sqlDouble.state.hasTable = false;
          if (/SELECT/i.test(src)) {
            if (!window.__sqlDouble.state.hasTable) throw new Error('no such table: t');
            return [{ columns: ['v'], values: [[1]] }];
          }
          return [];
        }
        if (window.__sqlDouble.rows) {
          return [{ columns: ['n'], values: window.__sqlDouble.rows }];
        }
        return [{ columns: ['id', 'name'], values: [[1, 'alpha'], [2, null]] }];
      };
      this.close = function() {
        window.__sqlDouble.state.hasTable = false;
        window.__sqlDouble.closed++;
      };
    }
  });
};
`,
  }));
}

// A valid 1x1 transparent PNG, base64-encoded (used by the Pyodide double).
export const TEST_PNG_B64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

// ---------------------------------------------------------------------------
// API-boundary double: Pyodide runtime — labeled per Phase 2 handoff §0/§7.
// This is a RENDERER-PATH TEST DOUBLE ONLY: it fakes window.loadPyodide so
// the Python executor's renderer path (stdout/stderr lines, Out: return line,
// plot block production/restore) can run without the ~12MB CDN download. It
// does not replace real UI interaction — the cell is run with the real run
// button and asserted through the real DOM.
// ---------------------------------------------------------------------------
export async function installPyodideDouble(page) {
  await page.addInitScript((pngB64) => {
    // API-boundary double (Pyodide runtime) — labeled per Phase 2 rules.
    window.__pyDouble = { stdoutCalls: [], stderrCalls: [] };
    window.loadPyodide = function(opts) {
      const stdout = opts && opts.stdout;
      const stderr = opts && opts.stderr;
      return Promise.resolve({
        loadPackage: async function() {},
        runPythonAsync: function(code) {
          const src = String(code);
          // matplotlib AGG bootstrap line issued by the executor
          if (src.indexOf('matplotlib.use') !== -1) return Promise.resolve(undefined);
          // matplotlib figure-capture snippet issued by the executor
          if (src.indexOf('_plt.get_fignums') !== -1) {
            return Promise.resolve(JSON.stringify([pngB64]));
          }
          // "user code" for the double-backed tests
          if (src.indexOf('plt.plot') !== -1) {
            if (typeof stdout === 'function') { stdout('PY-STDOUT'); window.__pyDouble.stdoutCalls.push('PY-STDOUT'); }
            return Promise.resolve('PY-RESULT');
          }
          return Promise.resolve(undefined);
        },
      });
    };
  }, TEST_PNG_B64);
}

// ---------------------------------------------------------------------------
// API-boundary double (Pyodide runtime) for the P3-B queue rows. It records
// START/END markers, delays per user-code tag, can throw when a shared name is
// missing, can fail the first load, and answers the inspector snippet with a
// configurable sequence of snapshots. Labeled double — the real runtime is not
// downloaded; the cell is still run through the real button and asserted in the
// real DOM.
// ---------------------------------------------------------------------------
export async function installPyodideQueueDouble(page, config) {
  await page.addInitScript((cfg) => {
    const log = [];
    const state = {};
    window.__pyQueueDouble = { log: log, state: state };
    let loadCount = 0;

    function sleep(ms) { return new Promise(function(r) { setTimeout(r, ms); }); }
    function mark(ev, tag, extra) {
      log.push(Object.assign({ ev: ev, tag: tag, t: Date.now() }, extra || {}));
    }

    window.loadPyodide = function(opts) {
      loadCount++;
      if (cfg.hangFirstLoad && loadCount === 1) {
        return new Promise(function() {});
      }
      if (cfg.failFirstLoad && loadCount === 1) {
        return Promise.reject(new Error(cfg.failMessage || 'CDN load failed (double)'));
      }
      const stdout = opts && opts.stdout;
      const stderr = opts && opts.stderr;
      return Promise.resolve({
        loadPackage: async function(name) { mark('loadPackage', String(name)); },
        pyimport: function() {
          return { install: async function(name) { mark('install', String(name)); } };
        },
        runPythonAsync: async function(code) {
          const src = String(code);
          // matplotlib AGG bootstrap + figure capture issued by the executor
          if (src.indexOf('matplotlib.use') !== -1) return undefined;
          if (src.indexOf('_plt.get_fignums') !== -1) return '[]';
          // inspector introspection snippet
          if (src.indexOf('_vars.append') !== -1) {
            const snap = (cfg.snapshots && cfg.snapshots.length)
              ? cfg.snapshots.shift()
              : { vars: [] };
            mark('INTROSPECT_START', String(snap.name || ''));
            await sleep(snap.delay || 0);
            if (snap.stdout && stdout) stdout(snap.stdout);
            mark('INTROSPECT_END', String(snap.name || ''));
            return JSON.stringify(snap.vars || []);
          }
          let run = null;
          const runs = cfg.runs || [];
          for (let i = 0; i < runs.length; i++) {
            if (runs[i].match && src.indexOf(runs[i].match) !== -1) { run = runs[i]; break; }
          }
          const tag = run ? run.tag : 'unknown';
          mark('START', tag);
          if (run && run.hang) return new Promise(function() {});
          await sleep(run && run.delay ? run.delay : 0);
          if (run && run.throwIfMissing && !(run.throwIfMissing in state)) {
            mark('END', tag, { threw: true });
            throw new Error('NameError: name ' + run.throwIfMissing + ' is not defined');
          }
          if (run && run.set) state[run.set] = run.value;
          if (run && run.stdout && stdout) stdout(run.stdout);
          if (run && run.stderr && stderr) stderr(run.stderr);
          mark('END', tag);
          return run && run.result !== undefined ? run.result : undefined;
        },
      });
    };
  }, config || {});
}

/** Read the queue double's ordered START/END log. */
export async function pyQueueLog(page) {
  return page.evaluate(() => (window.__pyQueueDouble ? window.__pyQueueDouble.log : []));
}

// ---------------------------------------------------------------------------
// P3-D harness instrumentation (test-only; no app hooks). Counts listener
// registrations, BroadcastChannel constructions and whether the single runner
// frame exists. Installed before the app boots.
// ---------------------------------------------------------------------------
export async function installRetentionCounters(page) {
  await page.addInitScript(() => {
    window.__retention = {
      add: 0, remove: 0, globalAdd: 0, globalRemove: 0, bc: 0,
    };
    function isGlobalTarget(t) {
      return t === window || t === document || t === document.body;
    }
    const add = EventTarget.prototype.addEventListener;
    const remove = EventTarget.prototype.removeEventListener;
    EventTarget.prototype.addEventListener = function() {
      window.__retention.add++;
      if (isGlobalTarget(this)) window.__retention.globalAdd++;
      return add.apply(this, arguments);
    };
    EventTarget.prototype.removeEventListener = function() {
      window.__retention.remove++;
      if (isGlobalTarget(this)) window.__retention.globalRemove++;
      return remove.apply(this, arguments);
    };
    if (typeof window.BroadcastChannel === 'function') {
      const BC = window.BroadcastChannel;
      window.BroadcastChannel = function() {
        window.__retention.bc++;
        return new BC(...arguments);
      };
      window.BroadcastChannel.prototype = BC.prototype;
    }
  });
}

/**
 * Install (before page scripts) a property hook that wraps CodeMirror as soon
 * as the CDN script assigns it. Every editor, including the boot render, is
 * tracked, together with the change handlers registered through on/off. The
 * assertions therefore observe real wrapper connectivity and stale handlers.
 */
export async function installCodeMirrorCounters(page) {
  await page.addInitScript(() => {
    window.__cmTrack = [];
    let raw = null;
    let wrapped = null;
    function wrap(api) {
      if (typeof api !== 'function' || !api.prototype) return api;
      const proto = api.prototype;
      if (!proto.__retentionWrapped) {
        const on = proto.on;
        const off = proto.off;
        proto.on = function(type, fn) {
          if (type === 'change') {
            if (!this.__changeHandlers) this.__changeHandlers = [];
            this.__changeHandlers.push(fn);
          }
          return on.apply(this, arguments);
        };
        proto.off = function(type, fn) {
          if (type === 'change' && this.__changeHandlers) {
            const i = this.__changeHandlers.indexOf(fn);
            if (i !== -1) this.__changeHandlers.splice(i, 1);
          }
          return off.apply(this, arguments);
        };
        proto.__retentionWrapped = true;
      }
      function WrappedCodeMirror() {
        const inst = api.apply(this, arguments);
        if (inst) window.__cmTrack.push(inst);
        return inst;
      }
      WrappedCodeMirror.prototype = proto;
      Object.keys(api).forEach(function(k) {
        try { WrappedCodeMirror[k] = api[k]; } catch (e) { /* static copy is best-effort */ }
      });
      return WrappedCodeMirror;
    }
    Object.defineProperty(window, 'CodeMirror', {
      configurable: true,
      // The CDN assigns the object first and populates it afterwards, so wrap
      // lazily on the first read (the app's first use) when it is a function.
      get: function() {
        if (!wrapped && raw && typeof raw === 'function') wrapped = wrap(raw);
        return wrapped || raw;
      },
      set: function(v) { raw = v; wrapped = null; },
    });
  });
}

/** Snapshot the retention counters and DOM invariants. */
export async function retentionSnapshot(page) {
  return page.evaluate(() => {
    const track = window.__cmTrack || [];
    let connected = 0;
    let staleHandlers = 0;
    for (let i = 0; i < track.length; i++) {
      const inst = track[i];
      if (!inst) continue;
      let wrapper = null;
      try { wrapper = inst.getWrapperElement ? inst.getWrapperElement() : null; } catch (e) {}
      if (wrapper && wrapper.isConnected) {
        connected++;
      } else {
        staleHandlers += inst.__changeHandlers ? inst.__changeHandlers.length : 0;
      }
    }
    return {
      listeners: window.__retention || {
        add: 0, remove: 0, globalAdd: 0, globalRemove: 0, bc: 0,
      },
      cm: { tracked: track.length, connected: connected, staleHandlers: staleHandlers },
      editorDom: document.querySelectorAll('.CodeMirror').length,
      runnerFrames: document.querySelectorAll('iframe[data-nb-js-runner]').length,
      cellFrames: document.querySelectorAll('#cellsList iframe').length,
    };
  });
}
