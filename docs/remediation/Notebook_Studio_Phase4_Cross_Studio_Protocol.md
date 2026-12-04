# Notebook Studio — Phase 4 cross-studio protocol comparison (binding pre-step for P4-D)

Status: **complete for the v1 comparison; the v2 live-peer probe is blocked until v2 exists and is
recorded as a dated addendum during P4-D.** Written 2026-12-03 on `wp/phase1`. This document reads the
two shipped peers at pinned commits; it does not modify them. Gate G4 is not declared.

## 1. Pinned peers and file identities

| Peer | Repository | Pinned commit | File | Blob (git) | SHA-256 | Bytes (LF) |
| --- | --- | --- | --- | --- | --- | ---: |
| Markdown Studio | `C:\Git\markdown_studio` | `92b635c2aa6499687e573b5f67ba7809d3d10007` | `scripts/markdown-studio.html` | `567402aac4d087dd1695309fd2a561c8d033de9d` | `759C2A95F27D576BD2D0979A8AA05AE471FB21BCC57113E0D70F529261C13139` | 237,594 |
| Notepad Studio | `C:\Git\notepad_studio` | `690cfc8e8e032fe78044da5fcdbe961baffde3c4` | `scripts/notepad-studio.html` | `5c30b6328d46e3fad07f3e67b6a10c8c61c29d66` | `CD5B49DF8957C7FBFFBC0E05BEBF65BFEEF7E62846C56D9AE738FBD7688AA156` | 147,840 |

Extraction: `git -C <repo> show <commit>:<path>` into `%TEMP%\opencode\p4d-protocol\`, then
`git rev-parse <commit>:<path>` and SHA-256 of the extracted bytes. Neither peer working tree was
modified (Notepad Studio has one unrelated untracked audit file; its HEAD is the pinned commit).
Notebook Studio is the subject; its current (v1) app blob at the time of this comparison is
`4991bdc5844e6858b0eb875545e517f6e01d699d` (P4-C final), and P4-D will change it.

## 2. Current wire contract (all three peers identical)

- Channel: `gemini_studio_bus` (`new BroadcastChannel('gemini_studio_bus')`, null-guarded).
- Queue key: `gemini_studio_transfer_queue_v1`, a JSON **array** capped by `slice(-10)`.
- Message: `{ id, targetApp, title, language, content, timestamp }`.
- Sender default language: notebook `python`, markdown `markdown`, notepad `text`.
- Sender behavior: push to the queue, write it, broadcast, then toast
  `Sent "<title>" to <TARGET> Studio!` **unconditionally** (before any acknowledgement).
- Receiver behavior: ignore anything whose `targetApp !== STUDIO_APP`; remove the queue entry by
  `id`; insert a new cell/tab; toast `Imported "<title>" from Studio Bus`.
- Boot and focus both replay the queue (`checkPendingTransfers` on `focus` and at init);
  `BroadcastChannel.onmessage` delivers live messages.
- No `schemaVersion`, no sender identity, no content-length limit, no expiry, no acknowledgement,
  no processed/dedupe set, and no retry/failure state.

### 2.1 Notebook Studio (subject, current v1) — `scripts/notebook-studio.html` L5378–L5453

Condensed excerpt (comments and formatting omitted; the peers below are quoted verbatim):

```js
const studioBus = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('gemini_studio_bus') : null;
const TRANSFER_QUEUE_KEY = 'gemini_studio_transfer_queue_v1';
const STUDIO_APP = 'notebook';
// readTransferQueue(): JSON.parse or []; writeTransferQueue(list): slice(-10)
function sendToStudio(targetApp, payload) {
  const message = { id: uid(), targetApp, title: payload.title,
    language: payload.language || 'python', content: payload.content, timestamp: Date.now() };
  const queue = readTransferQueue(); queue.push(message); writeTransferQueue(queue);
  if (studioBus) { try { studioBus.postMessage(message); } catch (e) {} }
  showToast('Sent "' + message.title + '" to ' + targetApp.toUpperCase() + ' Studio!');
}
function handleIncomingTransfer(payload) {
  if (!payload || payload.targetApp !== STUDIO_APP) return;
  const queue = readTransferQueue().filter(function(item) { return item.id !== payload.id; });
  writeTransferQueue(queue);
  const nb = getActiveNotebook();
  if (!nb) return;                       // entry already removed above
  syncActiveEditorsToModel();
  const lang = payload.language || 'python';
  const newCell = createCell(lang, payload.content || '', lang === 'markdown' ? 'markdown' : 'code');
  nb.cells.push(newCell); recordChange(); renderCells();
  showToast('Imported "' + (payload.title || 'Untitled') + '" from Studio Bus');
}
function checkPendingTransfers() {
  readTransferQueue().filter(function(item) { return item.targetApp === STUDIO_APP; })
    .forEach(handleIncomingTransfer);
}
studioBus.onmessage = function(e) { handleIncomingTransfer(e.data); };
window.addEventListener('focus', checkPendingTransfers);
```

### 2.2 Markdown Studio — `scripts/markdown-studio.html` L6137–L6195

```js
const studioBus = ... new BroadcastChannel('gemini_studio_bus') ...;
const TRANSFER_QUEUE_KEY = 'gemini_studio_transfer_queue_v1'; const STUDIO_APP = 'markdown';
function sendToStudio(targetApp, payload) {
  const message = { id: uid(), targetApp, title: payload.title,
    language: payload.language || 'markdown', content: payload.content, timestamp: Date.now() };
  const queue = readTransferQueue(); queue.push(message); writeTransferQueue(queue);
  if (studioBus) { try { studioBus.postMessage(message); } catch (e) {} }
  showToast(`Sent "${message.title}" to ${targetApp.toUpperCase()} Studio!`);
}
function handleIncomingTransfer(payload) {
  if (!payload || payload.targetApp !== STUDIO_APP) return;
  const queue = readTransferQueue().filter(item => item.id !== payload.id); writeTransferQueue(queue);
  const name = (payload.title || 'imported').endsWith('.md') ? payload.title : payload.title + '.md';
  addTab(name, payload.content || '');           // language ignored; always a new tab
  showToast(`Imported "${name}" from Studio Bus`);
}
function checkPendingTransfers() {
  readTransferQueue().filter(item => item.targetApp === STUDIO_APP).forEach(handleIncomingTransfer);
}
studioBus.onmessage = e => handleIncomingTransfer(e.data);
window.addEventListener('focus', checkPendingTransfers);
```

### 2.3 Notepad Studio — `scripts/notepad-studio.html` L3895–L3952

```js
const studioBus = ... new BroadcastChannel('gemini_studio_bus') ...;
const TRANSFER_QUEUE_KEY = 'gemini_studio_transfer_queue_v1'; const STUDIO_APP = 'notepad';
function sendToStudio(targetApp, payload) {
  const message = { id: uid(), targetApp, title: payload.title,
    language: payload.language || 'text', content: payload.content, timestamp: Date.now() };
  const queue = readTransferQueue(); queue.push(message); writeTransferQueue(queue);
  if (studioBus) { try { studioBus.postMessage(message); } catch (e) {} }
  showToast('Sent "' + message.title + '" to ' + targetApp.toUpperCase() + ' Studio!');
}
function handleIncomingTransfer(payload) {
  if (!payload || payload.targetApp !== STUDIO_APP) return;
  const queue = readTransferQueue().filter(function(item) { return item.id !== payload.id; });
  writeTransferQueue(queue);
  createNewTab(payload.title || 'imported.txt', payload.content || '', payload.language || 'text');
  showToast('Imported "' + (payload.title || 'Untitled') + '" from Studio Bus');
}
function checkPendingTransfers() {
  readTransferQueue().filter(function(item) { return item.targetApp === STUDIO_APP; })
    .forEach(handleIncomingTransfer);
}
studioBus.onmessage = function(e) { handleIncomingTransfer(e.data); };
window.addEventListener('focus', checkPendingTransfers);
```

## 3. Diff table

| Aspect | Notebook v1 | Markdown v1 | Notepad v1 |
| --- | --- | --- | --- |
| Channel / key | `gemini_studio_bus` / `…_v1` | identical | identical |
| Queue shape / cap | array, `slice(-10)` | identical | identical |
| Message fields | `id,targetApp,title,language,content,timestamp` | identical | identical |
| Send default language | `python` | `markdown` | `text` |
| Send status timing | `Sent …` immediately | identical | identical |
| Receive filter | `targetApp === 'notebook'` | `'markdown'` | `'notepad'` |
| Queue removal timing | before the `getActiveNotebook()` guard and before insert | before insert | before insert |
| Insertion | one new code/markdown cell (language mapped) | one new tab (language ignored) | one new tab (language recorded) |
| Duplicate broadcast with same id | inserts again (no processed set) | inserts again | inserts again |
| Two tabs / two windows | both may insert; shared workspace, localStorage race | both insert separate tabs | both insert separate tabs |
| Delivery failure (no target container) | message removed then dropped (lost) | always inserts | always inserts |
| Expiry / size limit / ack / retry | none | none | none |
| Language normalization | none (raw `payload.language`) | none | none |

## 4. Compatibility decision (v2 is additive on the same channel and key)

1. **Channel and queue key are frozen.** v2 keeps `gemini_studio_bus` and
   `gemini_studio_transfer_queue_v1`; the queue stays a JSON **array** capped at 10 so every v1
   reader (`Array.isArray`, `slice(-10)`, `filter`) keeps working.
2. **v2 → v1 delivery works.** A v1 receiver ignores unknown fields (`schemaVersion`, `senderApp`,
   `contentLength`, `expiresAt`, `ackRequested`), accepts the same six required fields, and inserts
   once. Because it never acks, the v2 sender must remain `Queued for <target> (not yet
   acknowledged)` — never `Delivered`.
3. **v1 → v2 delivery works.** A message without `schemaVersion` is normalized to the v2 shape
   (derived `senderApp: 'legacy'`, `contentLength`, `expiresAt = timestamp + TTL`, `ackRequested`
   effectively false), deduped by its `id`, delivered at most once, and acked.
4. **Acks cannot be mistaken for transfers by v1 peers.** The ack carries no `targetApp`, so every
   v1 receiver's `payload.targetApp !== STUDIO_APP` guard rejects it. Acks are `type: 'ack'` and are
   never inserted.
5. **The new state key is private to v2.** `gemini_studio_bus_state_v2` (processed/acks) is read and
   written only by the v2 notebook path; v1 peers ignore it. It is written lazily on the first
   transfer, never on boot.
6. **v1 queue writes can truncate v2 state.** A v1 peer still `slice(-10)`s the shared array, so v2
   must (a) keep the queue at ≤10, (b) treat the durable processed/ack records — not the queue — as
   the at-most-once authority, and (c) tolerate a vanished queue entry (deliver from the broadcast or
   fail retryably, never duplicate).
7. **Same-origin scope is explicit.** Bus + queue + state are per origin. Cross-app delivery
   requires both apps on the same origin; in the tested Chromium, `file://` documents are treated as
   opaque origins, so two different app files on `file://` do not reliably share BroadcastChannel or
   localStorage (the single-app workspace does). Loopback HTTP is the live cross-app path. Cross-browser
   profiles and cross-origin iframes are out of scope.
8. **No delivery claim without an ack.** A local queue write or broadcast is never "Delivered"; the
   status is `Sending…` until a broadcast/durable ack, `Queued…` on timeout, and an explicit failure
   on a rejected write.

## 5. Evidence

- The excerpts in §2 are verbatim from the pinned blobs (hashes in §1), read on 2026-12-03.
- Protocol-level fixtures (S5-17…S5-22) simulate a v1 receiver double with the exact §2 handler shape
  and a v1-shaped message, so the compatibility rules are executable without shipping a peer.
- Real-browser peer probe (open a pinned peer page and send one notebook-authored message; confirm one
  insertion and an unacknowledged sender status): **blocked until v2 exists**, because the
  truthful-status half (`Queued…`, never `Delivered`) is the behavior P4-D adds; today's v1 sender
  toasts `Sent` unconditionally. The probe is executed during P4-D and recorded in a dated addendum
  here and in the P4-D record. If the pinned peer cannot be served on the test origin, the addendum
  records the exact blocker and S5-22's v1-receiver fixture remains the protocol-level evidence.

### 5.1 Probe procedure (P4-D)

1. Serve the notebook v2 app and the pinned Notepad Studio app from one loopback HTTP origin (the bus
   is same-origin).
2. Open both pages; send one cell from Notebook Studio to Notepad.
3. Expect exactly one new Notepad tab with the transferred content, and the Notebook sender status
   `Queued for NOTEPAD (not yet acknowledged)` (a v1 peer never acks), never `Delivered`.
4. Repeat with a second notebook tab open: still exactly one insertion (the claim/dedupe path).
5. Record the observed strings and counts here and in the P4-D record. If the peer cannot be served,
   state the exact blocker and rely on the S5-22 v1-receiver fixture.

## 6. Drift rule

Any future message-shape change must be additive or coordinated in all three repositories. The
channel name, queue key, and JSON-array queue shape are frozen for Phase 4 and must not change without
a coordinated peer release.

## Addendum A — live v1 peer probe (2026-12-03)

Executed against the P4-D candidate (app blob `fffd580f19c28e1e768aceb97c3db26cb64663fd`) and the
pinned Notepad Studio file at `%TEMP%\opencode\p4d-protocol\notepad-studio-pinned.html` (blob
`5c30b632…`):

```text
node tests/tools/bus-peer-probe.mjs scripts/notebook-studio.html C:\Users\jmc53\AppData\Local\Temp\opencode\p4d-protocol\notepad-studio-pinned.html notepad
```

Observed (probe exit 0):

```json
{
  "peerTarget": "notepad",
  "tabsBefore": 3,
  "tabsAfter": 4,
  "activeTitle": "⚡javascript_cell.txt✕",
  "content": "console.log(\"BUS-PROBE\");",
  "senderStatus": "Queued for NOTEPAD (not yet acknowledged)",
  "tabsAfterFocus": 4,
  "queueAfterDelivery": "[]",
  "passed": true
}
```

This confirms the v2 sender delivered one document to the real v1 peer, the content survived
byte-for-byte, the shared queue entry was consumed, a focus replay inserted nothing, and the v2 sender
truthfully reported `Queued…` rather than claiming delivery because a v1 peer never acks. The peer
file was read at the pinned commit and served from the same loopback origin; no peer file was
modified.

## Addendum B — v2 state buckets (2026-12-03)

The handoff §3.4 names `{ processed, acks }`; the implemented `gemini_studio_bus_state_v2` value also
carries a transient `claims` bucket (`{ by, at }` per id, pruned after 5 s) used by the claim/settle
step. `processed` and `acks` expire after 7 days; the key is written lazily on the first
receive/ack, never on boot.
