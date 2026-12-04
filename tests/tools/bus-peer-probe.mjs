// Phase 4 P4-D cross-studio compatibility probe (test-only tool).
//
// Serves a Notebook Studio app and a pinned peer app from one loopback HTTP
// origin (the bus is same-origin), sends one real Notebook cell to the peer,
// and reports whether exactly one document appeared and whether the v2 sender
// truthfully stayed unacknowledged (a v1 peer never acks).
//
// Usage:
//   node tests/tools/bus-peer-probe.mjs <notebook-studio.html> <peer-studio.html> [peerTarget]
//
// The peerTarget defaults to "notepad" (the notebook UI's send target).
// Exit code 0 = probe passed; 1 = probe failed; 2 = usage.

import { chromium } from '@playwright/test';
import http from 'node:http';
import fs from 'node:fs';

const [notebookPath, peerPath, peerTarget = 'notepad'] = process.argv.slice(2);
if (!notebookPath || !peerPath) {
  console.error('usage: node tests/tools/bus-peer-probe.mjs <notebook.html> <peer.html> [target]');
  process.exit(2);
}

const files = {
  '/notebook.html': fs.readFileSync(notebookPath),
  '/peer.html': fs.readFileSync(peerPath),
};

const server = http.createServer((req, res) => {
  const body = files[(req.url || '').split('?')[0]];
  if (!body) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end(body);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:' + server.address().port;

const workspace = {
  activeId: 'probe-nb',
  notebooks: [{
    id: 'probe-nb',
    name: 'probe.nb',
    cells: [{
      id: 'probe-cell',
      type: 'code',
      language: 'javascript',
      content: 'console.log("BUS-PROBE");',
      executionCount: null,
    }],
  }],
};

const browser = await chromium.launch();
const context = await browser.newContext();
let result;
try {
  const notebook = await context.newPage();
  await notebook.addInitScript((ws) => {
    if (!localStorage.getItem('np_notebook_state')) {
      localStorage.setItem('np_notebook_state', JSON.stringify(ws));
    }
  }, workspace);
  await notebook.goto(base + '/notebook.html');
  await notebook.waitForSelector('.notebook-cell .CodeMirror', { state: 'visible', timeout: 60000 });

  const peer = await context.newPage();
  await peer.goto(base + '/peer.html');
  await peer.waitForSelector('#tabsList .tile, #tabsList .tab-item', { state: 'visible', timeout: 60000 });

  const tabsBefore = await peer.evaluate(() =>
    document.querySelectorAll('#tabsList .tab-item, #tabsList .tile').length);

  await notebook.locator('.notebook-cell').first()
    .locator('.cell-action-btn[data-action="send-notepad"]').click();

  await peer.waitForFunction((before) =>
    document.querySelectorAll('#tabsList .tab-item, #tabsList .tile').length > before,
  tabsBefore, { timeout: 30000 });

  // A v1 peer never acks: the truthful v2 sender must settle on "Queued…".
  await notebook.waitForFunction(() => {
    const t = document.getElementById('toastMessage');
    return t && /Queued for .*not yet acknowledged/.test(t.textContent || '');
  }, null, { timeout: 15000 });

  const senderStatus = await notebook.locator('#toastMessage').textContent();
  const peerState = await peer.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('#tabsList .tab-item, #tabsList .tile'));
    const active = tabs.find((t) => t.classList.contains('active')) || tabs[tabs.length - 1];
    const cm = document.querySelector('.CodeMirror');
    return {
      tabs: tabs.length,
      activeTitle: active ? (active.textContent || '').trim() : '',
      content: cm && cm.CodeMirror ? cm.CodeMirror.getValue() : null,
    };
  });

  // A focus replay must not insert a second document.
  await peer.evaluate(() => window.dispatchEvent(new Event('focus')));
  const tabsAfterFocus = await peer.evaluate(() =>
    document.querySelectorAll('#tabsList .tab-item, #tabsList .tile').length);

  const queue = await notebook.evaluate(() => localStorage.getItem('gemini_studio_transfer_queue_v1'));
  result = {
    peerTarget,
    tabsBefore,
    tabsAfter: peerState.tabs,
    activeTitle: peerState.activeTitle,
    content: peerState.content,
    senderStatus,
    tabsAfterFocus,
    queueAfterDelivery: queue,
  };
  const passed = result.tabsAfter === tabsBefore + 1 &&
    result.tabsAfterFocus === tabsBefore + 1 &&
    (result.content || '').indexOf('BUS-PROBE') !== -1 &&
    /Queued for .*not yet acknowledged/.test(result.senderStatus || '') &&
    (result.queueAfterDelivery === null || result.queueAfterDelivery === '[]');
  result.passed = passed;
  if (!passed) process.exitCode = 1;
} finally {
  await context.close();
  await browser.close();
  server.close();
}
console.log(JSON.stringify(result, null, 2));
