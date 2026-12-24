// Phase 4 P4-D Studio Bus v2 matrix (docs/remediation/Notebook_Studio_Phase4_Handoff.md §8).
// Rows S5-17..S5-22 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts). NB_APP_PATH runs the whole spec against the byte-exact P4-C
// app for the negative control.
//
// The BroadcastChannel probe is a labeled test-side API-boundary peer: it is
// injected by the test (never by the app), records what the app broadcasts, and
// can post a v2 ack or a transfer. No app test hooks; no .skip/.only; no fixed
// sleeps (waits are expect.poll on app state or on a real contract timeout).

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];
const TTL_MS = 600000;
const PROCESSED_TTL_MS = 604800000;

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

function workspace(cells, id = 'nbP4D', name = 'phase4d.nb') {
  return { activeId: id, notebooks: [{ id: id, name: name, cells: cells }] };
}

function v2Message(id, content, extra = {}) {
  const now = Date.now();
  return {
    schemaVersion: 2,
    id: id,
    senderApp: 'notepad',
    targetApp: 'notebook',
    title: 'bus-' + id + '.js',
    language: 'javascript',
    content: content,
    contentLength: content.length,
    timestamp: now,
    expiresAt: now + TTL_MS,
    ackRequested: true,
    ...extra,
  };
}

function v1Message(id, content, extra = {}) {
  return {
    id: id,
    targetApp: 'notebook',
    title: 'v1-' + id + '.js',
    language: 'javascript',
    content: content,
    timestamp: Date.now(),
    ...extra,
  };
}

// --- Page helpers ------------------------------------------------------------

async function openWorkspace(page, appUrl, ws, extraStorage = {}) {
  await h.seedStorage(page, {
    np_notebook_state: JSON.stringify(ws),
    ...extraStorage,
  });
  await page.goto(appUrl, { timeout: 60000 });
  await h.waitForApp(page);
}

const PROBE_SCRIPT = `
  // Labeled test-side peer: records bus traffic for assertions only.
  window.__busProbe = { sent: [], acks: [] };
  try {
    const probe = new BroadcastChannel('gemini_studio_bus');
    probe.onmessage = function(e) {
      const d = e.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'ack') window.__busProbe.acks.push(d);
      else window.__busProbe.sent.push(d);
    };
  } catch (e) {}
`;

async function installBusProbe(page) {
  await page.addInitScript(PROBE_SCRIPT);
}

async function probe(page) {
  return page.evaluate(() => window.__busProbe || { sent: [], acks: [] });
}

// A real sender writes the queue and then broadcasts; mirror both so the
// queued/removal assertions are meaningful (dedupe by id for a replay).
async function deliverBusMessage(page, message) {
  await page.evaluate((msg) => {
    const key = 'gemini_studio_transfer_queue_v1';
    let list = [];
    try { list = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    list = list.filter((m) => m && m.id !== msg.id).concat([msg]);
    localStorage.setItem(key, JSON.stringify(list.slice(-10)));
    const ch = new BroadcastChannel('gemini_studio_bus');
    ch.postMessage(msg);
    ch.close();
  }, message);
}

async function postBusAck(page, id) {
  await page.evaluate((ackId) => {
    const ch = new BroadcastChannel('gemini_studio_bus');
    ch.postMessage({
      schemaVersion: 2,
      type: 'ack',
      id: ackId,
      receiverApp: 'notepad',
      timestamp: Date.now(),
    });
    ch.close();
  }, id);
}

async function readQueue(page) {
  const raw = await h.readStorage(page, 'gemini_studio_transfer_queue_v1');
  if (!raw) return [];
  try { return JSON.parse(raw); } catch (e) { return []; }
}

async function readStateRaw(page) {
  return h.readStorage(page, 'gemini_studio_bus_state_v2');
}

async function readState(page) {
  const raw = await readStateRaw(page);
  if (!raw) return { processed: {}, acks: {}, claims: {} };
  return JSON.parse(raw);
}

async function sendFirstCellToNotepad(page, index = 0) {
  await page.locator('.notebook-cell').nth(index)
    .locator('.cell-action-btn[data-action="send-notepad"]').click();
}

async function storedCellCount(page) {
  const raw = await h.readStorage(page, 'np_notebook_state');
  if (!raw) return -1;
  try {
    const parsed = JSON.parse(raw);
    return parsed.notebooks[0].cells.length;
  } catch (e) {
    return -2;
  }
}

for (const origin of ORIGINS) {
  test.describe(`phase4d-studio-bus @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S5-17: outbound v2 shape, normalized language, and size limit.
    // ---------------------------------------------------------------
    test('S5-17 N10: outbound v2 message shape and size limit', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installBusProbe(page);
      const huge = 'x'.repeat(100001);
      await openWorkspace(page, appUrl, workspace([
        cell('huge', 'python', huge),
        cell('send', 'javascript', 'console.log(1);'),
      ]));

      // Over-limit: explicit failure, no queue write, no broadcast.
      await sendFirstCellToNotepad(page, 0);
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toContain('Transfer failed: content is 100001 characters');
      expect((await probe(page)).sent).toHaveLength(0);
      expect(await readQueue(page)).toEqual([]);

      // Valid: exactly one v2 broadcast with every documented field.
      await sendFirstCellToNotepad(page, 1);
      await expect.poll(async () => (await probe(page)).sent.length, { timeout: 15000 })
        .toBe(1);
      const msg = (await probe(page)).sent[0];
      expect(msg.schemaVersion).toBe(2);
      expect(typeof msg.id).toBe('string');
      expect(msg.id.length).toBeGreaterThan(0);
      expect(msg.senderApp).toBe('notebook');
      expect(msg.targetApp).toBe('notepad');
      expect(msg.title).toBe('javascript_cell.txt');
      expect(msg.language).toBe('javascript');
      expect(msg.content).toBe('console.log(1);');
      expect(msg.contentLength).toBe(msg.content.length);
      expect(Number.isInteger(msg.timestamp)).toBe(true);
      expect(msg.expiresAt - msg.timestamp).toBe(TTL_MS);
      expect(msg.ackRequested).toBe(true);

      const queue = await readQueue(page);
      expect(queue).toHaveLength(1);
      expect(queue[0]).toEqual(msg);

      // text/missing/unknown transfers normalize to markdown (prose is never
      // mislabelled Python). Drive the real language control, as in P4-C.
      await page.evaluate(() => {
        const sel = document.querySelectorAll('.notebook-cell .cell-lang-select')[1];
        sel.add(new Option('text', 'text'));
        sel.value = 'text';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await sendFirstCellToNotepad(page, 1);
      await expect.poll(async () => (await probe(page)).sent.length, { timeout: 15000 })
        .toBe(2);
      expect((await probe(page)).sent[1].language).toBe('markdown');

      // The queue keeps its documented 10-item cap; the oldest entry drops.
      const firstId = msg.id;
      for (let i = 0; i < 9; i++) await sendFirstCellToNotepad(page, 1);
      const capped = await readQueue(page);
      expect(capped).toHaveLength(10);
      expect(capped.some((m) => m.id === firstId)).toBe(false);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-18: delivery status is acknowledged, never assumed.
    // ---------------------------------------------------------------
    test('S5-18 N10: status is ack-gated and truthful', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installBusProbe(page);
      await openWorkspace(page, appUrl, workspace([cell('s', 'javascript', 'return 1;')]));

      await sendFirstCellToNotepad(page);
      await expect.poll(async () => (await probe(page)).sent.length, { timeout: 15000 })
        .toBe(1);
      const first = (await probe(page)).sent[0];
      await expect.poll(() => h.readToast(page), { timeout: 15000 }).toBe('Sending \u2026');
      expect(await h.readToast(page)).not.toContain('Delivered');

      // An ack for exactly this id settles the status.
      await postBusAck(page, first.id);
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toBe('Delivered to NOTEPAD');

      // No ack: after the contract timeout the sender must say queued, and
      // the queue entry must remain (delivery is not proven).
      await sendFirstCellToNotepad(page);
      await expect.poll(async () => (await probe(page)).sent.length, { timeout: 15000 })
        .toBe(2);
      const second = (await probe(page)).sent[1];
      await expect.poll(() => h.readToast(page), { timeout: 15000 })
        .toBe('Queued for NOTEPAD (not yet acknowledged)');
      const queue = await readQueue(page);
      expect(queue.some((m) => m.id === second.id)).toBe(true);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-19: at most once across two tabs, broadcast and focus replay.
    // ---------------------------------------------------------------
    test('S5-19 N10: one insertion across two tabs, broadcast and focus', async ({ browser }) => {
      const ctx = await browser.newContext();
      const a = await ctx.newPage();
      const b = await ctx.newPage();
      const monA = h.trackErrors(a, origin);
      const monB = h.trackErrors(b, origin);
      try {
        await installBusProbe(a);
        const ws = workspace([cell('m', 'javascript', 'return 0;')]);
        await h.seedStorage(a, { np_notebook_state: JSON.stringify(ws) });
        await a.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(a);
        // The second tab shares the same origin storage; seedStorage no-ops
        // when the key already exists.
        await h.seedStorage(b, { np_notebook_state: JSON.stringify(ws) });
        await b.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(b);
        const before = await storedCellCount(a);
        expect(before).toBe(1);

        const msg = v2Message('two-tabs-1', 'return 42;');
        await deliverBusMessage(a, msg);
        await expect.poll(() => storedCellCount(a), { timeout: 15000 }).toBe(before + 1);

        const stored = JSON.parse(await h.readStorage(a, 'np_notebook_state'));
        const inserted = stored.notebooks[0].cells.filter((c) => c.content === 'return 42;');
        expect(inserted).toHaveLength(1);
        const state = await readState(a);
        expect(state.processed['two-tabs-1']).toBeTruthy();
        expect(state.claims['two-tabs-1']).toBeUndefined();
        expect((await readQueue(a)).some((m) => m.id === 'two-tabs-1')).toBe(false);
        const acks = (await probe(a)).acks.filter((x) => x.id === 'two-tabs-1');
        expect(acks).toHaveLength(1);

        // Focus replay is synchronous through the processed path: no insert.
        await a.evaluate(() => window.dispatchEvent(new Event('focus')));
        await b.evaluate(() => window.dispatchEvent(new Event('focus')));
        await expect.poll(() => storedCellCount(a), { timeout: 10000 }).toBe(before + 1);
        expect(JSON.parse(await h.readStorage(a, 'np_notebook_state'))
          .notebooks[0].cells.filter((c) => c.content === 'return 42;')).toHaveLength(1);

        // AUD-P4D-01: two tabs replaying an already-processed id while its
        // queue entry exists must neither insert nor ack again. The winner's
        // ack is the only ack.
        const acksBefore = (await probe(a)).acks.filter((x) => x.id === msg.id).length;
        expect(acksBefore).toBe(1);
        await a.evaluate((m) => {
          localStorage.setItem('gemini_studio_transfer_queue_v1', JSON.stringify([m]));
        }, msg);
        await a.evaluate(() => window.dispatchEvent(new Event('focus')));
        await b.evaluate(() => window.dispatchEvent(new Event('focus')));
        await expect.poll(() => storedCellCount(a), { timeout: 10000 }).toBe(before + 1);
        await expect.poll(async () => (await readQueue(a)).length, { timeout: 10000 }).toBe(0);
        expect((await probe(a)).acks.filter((x) => x.id === msg.id)).toHaveLength(1);
        expect(JSON.parse(await h.readStorage(a, 'np_notebook_state'))
          .notebooks[0].cells.filter((c) => c.content === 'return 42;')).toHaveLength(1);
        monA.expectNone();
        monB.expectNone();
      } finally {
        await ctx.close();
      }
    });

    // ---------------------------------------------------------------
    // S5-20: recovery mode leaves the item queued; retry delivers once.
    // ---------------------------------------------------------------
    test('S5-20 N10: a failed delivery stays queued and retries once', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installBusProbe(page);
      await h.seedStorage(page, {
        np_notebook_state: JSON.stringify({ schemaVersion: 99, activeId: 'x', notebooks: [] }),
      });
      await page.goto(appUrl, { timeout: 60000 });
      await h.waitForApp(page);
      const before = await h.cellCount(page);

      const msg = v2Message('recovery-1', 'return 7;');
      await deliverBusMessage(page, msg);
      await deliverBusMessage(page, msg); // duplicate broadcast must not insert either
      // The recovery guard returns synchronously: nothing is inserted/acked.
      expect(await h.cellCount(page)).toBe(before);
      expect((await readQueue(page)).some((m) => m.id === msg.id)).toBe(true);
      expect(await readStateRaw(page)).toBeNull();
      expect((await probe(page)).acks.filter((x) => x.id === msg.id)).toHaveLength(0);

      // Resolve recovery through the real palette action, then retry via focus.
      page.once('dialog', (dialog) => dialog.accept());
      await page.click('#saveStatusItem');
      await page.fill('#cmdPaletteInput', 'Discard recovered storage');
      await page.locator('#cmdPaletteList .cmd-item', {
        hasText: 'Discard recovered storage and start fresh',
      }).click();
      await expect.poll(() => h.readStorage(page, 'np_notebook_state'), { timeout: 15000 })
        .toContain('"notebooks"');
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
      await expect.poll(() => h.cellCount(page), { timeout: 15000 }).toBe(before + 1);

      const state = await readState(page);
      expect(state.processed[msg.id]).toBeTruthy();
      expect(await readQueue(page)).toEqual([]);
      expect((await probe(page)).acks.filter((x) => x.id === msg.id)).toHaveLength(1);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-21: restart dedupe, expiry, and processed-TTL pruning.
    // ---------------------------------------------------------------
    test('S5-21 N10: restart dedupe, expiry and processed TTL', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installBusProbe(page);
      const msg = v2Message('restart-1', 'return 11;');
      await openWorkspace(page, appUrl,
        workspace([cell('m', 'javascript', 'return 0;')]),
        { gemini_studio_transfer_queue_v1: JSON.stringify([msg]) });
      await expect.poll(() => h.cellCount(page), { timeout: 15000 }).toBe(2);
      expect((await readState(page)).processed['restart-1']).toBeTruthy();

      // Replay the same id after restart: deduped, removed, re-acked, no insert.
      await page.evaluate((m) => {
        localStorage.setItem('gemini_studio_transfer_queue_v1', JSON.stringify([m]));
      }, msg);
      await page.reload({ timeout: 60000 });
      await h.waitForApp(page);
      await expect.poll(() => h.cellCount(page), { timeout: 15000 }).toBe(2);
      expect((await readState(page)).processed['restart-1']).toBeTruthy();
      expect(await readQueue(page)).toEqual([]);

      // Expired item: dropped on read with no delivery.
      const expiredCtx = await page.context().browser().newContext();
      try {
        const exp = await expiredCtx.newPage();
        const monExp = h.trackErrors(exp, origin);
        const old = v2Message('expired-1', 'return 12;');
        old.timestamp = Date.now() - TTL_MS - 1000;
        old.expiresAt = Date.now() - 1000;
        await h.seedStorage(exp, {
          np_notebook_state: JSON.stringify(workspace([cell('m', 'javascript', 'return 0;')])),
          gemini_studio_transfer_queue_v1: JSON.stringify([old]),
        });
        await exp.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(exp);
        await expect.poll(() => h.cellCount(exp), { timeout: 10000 }).toBe(1);
        expect((await readStateRaw(exp))).toBeNull();
        expect(await readQueue(exp)).toEqual([]);
        monExp.expectNone();
      } finally {
        await expiredCtx.close();
      }

      // Read-time pruning: a foreign-target expired entry is removed even
      // though this app never handles it, while a fresh foreign entry stays.
      const pruneCtx = await page.context().browser().newContext();
      try {
        const prune = await pruneCtx.newPage();
        const monPrune = h.trackErrors(prune, origin);
        const foreignExpired = v2Message('foreign-expired', 'x');
        foreignExpired.targetApp = 'notepad';
        foreignExpired.timestamp = Date.now() - TTL_MS - 1000;
        foreignExpired.expiresAt = Date.now() - 1000;
        const foreignFresh = v2Message('foreign-fresh', 'y');
        foreignFresh.targetApp = 'notepad';
        await h.seedStorage(prune, {
          np_notebook_state: JSON.stringify(workspace([cell('m', 'javascript', 'return 0;')])),
          gemini_studio_transfer_queue_v1: JSON.stringify([foreignExpired, foreignFresh]),
        });
        await prune.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(prune);
        await expect.poll(() => h.cellCount(prune), { timeout: 10000 }).toBe(1);
        const remaining = await readQueue(prune);
        expect(remaining.map((m) => m.id)).toEqual(['foreign-fresh']);
        monPrune.expectNone();
      } finally {
        await pruneCtx.close();
      }

      // Malformed notebook-target entries are dropped once and logged, never
      // delivered; a following valid entry still delivers.
      const invalidCtx = await page.context().browser().newContext();
      try {
        const invalid = await invalidCtx.newPage();
        const monInvalid = h.trackErrors(invalid, origin);
        const noId = {
          schemaVersion: 2,
          senderApp: 'notepad',
          targetApp: 'notebook',
          title: 'no-id.js',
          language: 'javascript',
          content: 'return 9;',
          timestamp: Date.now(),
          expiresAt: Date.now() + TTL_MS,
        };
        const badContent = v2Message('bad-content', 42);
        const good = v2Message('good-after-invalid', 'return 15;');
        await h.seedStorage(invalid, {
          np_notebook_state: JSON.stringify(workspace([cell('m', 'javascript', 'return 0;')])),
          gemini_studio_transfer_queue_v1: JSON.stringify([noId, badContent, good]),
        });
        await invalid.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(invalid);
        await expect.poll(() => h.cellCount(invalid), { timeout: 15000 }).toBe(2);
        // A focus replay must not deliver the invalid entries or insert again.
        await invalid.evaluate(() => window.dispatchEvent(new Event('focus')));
        await expect.poll(() => h.cellCount(invalid), { timeout: 10000 }).toBe(2);
        expect(await readQueue(invalid)).toEqual([]);
        const logText = await invalid.locator('#errorLogList').textContent();
        expect(logText).toContain('Dropped invalid queued transfer');
        monInvalid.expectNone();
      } finally {
        await invalidCtx.close();
      }

      // An inbound oversized item is rejected (removed + logged), never
      // inserted, without waiting for a sender-side validation.
      const overCtx = await page.context().browser().newContext();
      try {
        const over = await overCtx.newPage();
        const monOver = h.trackErrors(over, origin);
        const oversized = v2Message('over-1', 'x'.repeat(100001));
        await h.seedStorage(over, {
          np_notebook_state: JSON.stringify(workspace([cell('m', 'javascript', 'return 0;')])),
          gemini_studio_transfer_queue_v1: JSON.stringify([oversized]),
        });
        await over.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(over);
        await expect.poll(() => h.cellCount(over), { timeout: 10000 }).toBe(1);
        expect(await readQueue(over)).toEqual([]);
        const logText = await over.locator('#errorLogList').textContent();
        expect(logText).toContain('Rejected oversized transfer over-1');
        monOver.expectNone();
      } finally {
        await overCtx.close();
      }

      // Fresh processed record: same id is deduped (no insert), queue removed.
      const freshCtx = await page.context().browser().newContext();
      try {
        const fresh = await freshCtx.newPage();
        const monFresh = h.trackErrors(fresh, origin);
        const replay = v2Message('fresh-1', 'return 13;');
        await h.seedStorage(fresh, {
          np_notebook_state: JSON.stringify(workspace([cell('m', 'javascript', 'return 0;')])),
          gemini_studio_transfer_queue_v1: JSON.stringify([replay]),
          gemini_studio_bus_state_v2: JSON.stringify({
            processed: { 'fresh-1': { at: Date.now() - 1000, by: 'peer' } },
            acks: {},
            claims: {},
          }),
        });
        await fresh.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(fresh);
        await expect.poll(() => h.cellCount(fresh), { timeout: 10000 }).toBe(1);
        expect(await readQueue(fresh)).toEqual([]);
        monFresh.expectNone();
      } finally {
        await freshCtx.close();
      }

      // Expired processed record: TTL-pruned, so the message is delivered.
      const ttlCtx = await page.context().browser().newContext();
      try {
        const ttl = await ttlCtx.newPage();
        const monTtl = h.trackErrors(ttl, origin);
        const again = v2Message('ttl-1', 'return 14;');
        await h.seedStorage(ttl, {
          np_notebook_state: JSON.stringify(workspace([cell('m', 'javascript', 'return 0;')])),
          gemini_studio_transfer_queue_v1: JSON.stringify([again]),
          gemini_studio_bus_state_v2: JSON.stringify({
            processed: { 'ttl-1': { at: Date.now() - PROCESSED_TTL_MS - 1000, by: 'peer' } },
            acks: {},
            claims: {},
          }),
        });
        await ttl.goto(appUrl, { timeout: 60000 });
        await h.waitForApp(ttl);
        await expect.poll(() => h.cellCount(ttl), { timeout: 15000 }).toBe(2);
        expect((await readState(ttl)).processed['ttl-1']).toBeTruthy();
        monTtl.expectNone();
      } finally {
        await ttlCtx.close();
      }
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-22: legacy v1 messages and a v1 receiver double.
    // ---------------------------------------------------------------
    test('S5-22 N10: legacy v1 compatibility in both directions', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await installBusProbe(page);
      const legacy = v1Message('v1-1', 'return 3;');
      await openWorkspace(page, appUrl,
        workspace([cell('m', 'javascript', 'return 0;')]),
        { gemini_studio_transfer_queue_v1: JSON.stringify([legacy]) });
      await expect.poll(() => h.cellCount(page), { timeout: 15000 }).toBe(2);
      const state = await readState(page);
      expect(state.processed['v1-1']).toBeTruthy();
      const acks = (await probe(page)).acks.filter((x) => x.id === 'v1-1');
      expect(acks).toHaveLength(1);
      const realAck = acks[0];
      expect(Object.keys(realAck).sort()).toEqual(
        ['id', 'receiverApp', 'schemaVersion', 'timestamp', 'type']);
      expect(realAck.type).toBe('ack');
      expect(realAck.schemaVersion).toBe(2);
      // The app's real ack has no targetApp, so a v1 receiver's guard ignores
      // it instead of inserting a phantom document.
      expect(realAck.targetApp).toBeUndefined();
      const ackInserted = await page.evaluate((ack) => {
        const inserted = [];
        function v1Receive(payload) {
          if (!payload || payload.targetApp !== 'notepad') return;
          inserted.push(payload);
        }
        v1Receive(ack);
        return inserted.length;
      }, realAck);
      expect(ackInserted).toBe(0);
      expect(await readQueue(page)).toEqual([]);

      // A v2 outbound message is accepted by the pinned v1 receiver's exact
      // handler shape: it reads only targetApp/title/language/content and
      // inserts once; an ack has no targetApp and is ignored.
      await sendFirstCellToNotepad(page);
      await expect.poll(async () => (await probe(page)).sent.length, { timeout: 15000 })
        .toBe(1);
      const outbound = (await probe(page)).sent[0];
      const v1Result = await page.evaluate((msg) => {
        const inserted = [];
        function v1Receive(payload) {
          if (!payload || payload.targetApp !== 'notepad') return;
          inserted.push({
            title: payload.title,
            language: payload.language || 'text',
            content: payload.content,
          });
        }
        v1Receive(msg);
        const ack = { schemaVersion: 2, type: 'ack', id: msg.id,
          receiverApp: 'notebook', timestamp: Date.now() };
        const ackInserted = ack.targetApp === 'notepad';
        return { inserted, ackInserted };
      }, outbound);
      expect(v1Result.inserted).toHaveLength(1);
      expect(v1Result.inserted[0]).toEqual({
        title: outbound.title,
        language: outbound.language,
        content: outbound.content,
      });
      expect(v1Result.ackInserted).toBe(false);

      // The channel and the legacy queue key are unchanged.
      expect(await h.readStorage(page, 'gemini_studio_transfer_queue_v1')).toContain('schemaVersion');
      mon.expectNone();
    });
  });
}
