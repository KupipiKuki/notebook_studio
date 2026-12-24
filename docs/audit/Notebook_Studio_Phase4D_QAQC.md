# Notebook Studio - Phase 4 P4-D independent QA/QC report

**Scope:** Studio Bus v2 and at-most-once delivery (N10): the bus block in
`scripts/notebook-studio.html` (constants, queue read/write/prune,
`gemini_studio_bus_state_v2`, `normalizeBusLanguage`,
`buildBusTransfer`/`sendToStudio`, the ack watch, incoming normalization,
claim/deliver/confirm with the per-tab in-flight guard, `ackBusMessage`, and the
recovery guard), spec rows S5-17..S5-22 in
`tests/phase4-d-studio-bus.spec.js`, and `tests/tools/bus-peer-probe.mjs`.

Reviewer: independent QA/QC (spawned reviewer; not the P4-D coder and not the
Phase 4 auditor). Date: 2026-12-04. Repository `C:\Git\notebook_studio`, branch
`wp/phase1`, HEAD **`ad933a50696c039b7afbc53e3d789915630c458a`** ("Phase 4 P4-D:
Studio Bus v2, at-most-once delivery and truthful status (N10)") on top of
`49d24ec` (pinned cross-studio comparison) and `9fd51c4` (P4-C auditor
amendment), with `origin/wp/phase1` at `b2883f5`. The working tree was clean at
the start and end of the review; the only repository change made by this review
is this report.

**P4-D QA/QC verdict: PASS WITH FINDINGS.**
All 24 P4-D combinations pass (6 rows x 2 browsers x 2 origins), the byte-exact
pre-P4-D control fails 24/24 (every row on every combination), the full
committed matrix reaches **624/624** at `--workers=4` on the second run, and the
real pinned-v1 Notepad peer probe passes exactly as recorded. Six of the eight
requested independent mutants are caught. Two mutants survive and expose
test-coverage gaps, and an intermittent **cross-tab duplicate ack** was
reproduced (2 failures in 80 targeted S5-19 runs). The duplicate ack does not
produce a duplicate insert and the sender treats acks idempotently, but it
violates the handoff's S5-19 "one ack" assertion and makes the committed
`120/120` stability claim non-reproducible. QA-P4D-01 must be resolved (app fix
or an explicit spec amendment) before Gate G4; QA-P4D-02/03 are test-coverage
remediation. No duplicate insert, no ack without an insert, no claim without a
settle, and no false `Delivered` was found.

**Gate G4 is not declared by this report.** P4-D contributes the bus-schema,
size/expiry, ack-gated status, dedupe/at-most-once, recovery and v1-compatibility
evidence only. P4-E (failure UX / HTML reopen) and P4-F (static guards / final
package) remain unimplemented; gate declaration belongs to the independent
auditor.

---

## 1. Reviewed submission and scope

- **Commit under review:** `ad933a5`; parents `49d24ec` -> `9fd51c4`.
- **Commit file set (6 files):** the app, the new P4-D spec, the test-only
  probe, and three docs:
  - `scripts/notebook-studio.html` (+300/-29)
  - `tests/phase4-d-studio-bus.spec.js` (new, 484 lines)
  - `tests/tools/bus-peer-probe.mjs` (new, 130 lines)
  - `docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md` (+32)
  - `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` (+118)
  - `docs/remediation/Notebook_Studio_Cycle_Log.md` (+6)
- **Application scope reviewed:** the whole bus block (current lines 5377-5724),
  plus the surrounding initialization (`checkPendingTransfers()` at boot,
  `window` focus listener, `recoveryInfo`) and the `uid`/`createCell`/`recordChange`/
  `renderCells`/`getActiveNotebook` callees needed to reason about inserts.
- **Test scope reviewed:** `tests/phase4-d-studio-bus.spec.js` S5-17..S5-22, the
  test-side BroadcastChannel probe/fixtures, and `tests/tools/bus-peer-probe.mjs`.
- **Explicitly out of scope / not implemented:** P4-E and P4-F. None is claimed.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md`
  section 7 and Gate G4; handoff sections 3.4, 8 and 11; implementation record
  section 4; the P4-D cycle-log entries; the protocol document including
  Addendum A; the pinned peer files at `C:\Git\markdown_studio` `92b635c` and
  `C:\Git\notepad_studio` `690cfc8`.

---

## 2. Identity and no-unrelated-change verification

Independently derived from git and the working tree, before and after all test,
control, probe and mutant runs:

| Item | Value |
| --- | --- |
| HEAD | `ad933a50696c039b7afbc53e3d789915630c458a` |
| App git blob (`git hash-object`, also `HEAD:scripts/notebook-studio.html`) | `fffd580f19c28e1e768aceb97c3db26cb64663fd` |
| App SHA-256 (CRLF working tree) | `AD2FA5692E5DEAA312531EF8DD59565797B4F7230875488FDA2C1BF5C7736D3D` |
| Bytes | **237,826** |
| CRLF pairs / logical lines | **5,939 / 5,940** (5,939 LF, final line not CRLF-terminated) |
| Pre-P4-D app blob | `4991bdc5844e6858b0eb875545e517f6e01d699d` (P4-C final) |
| Control file `%TEMP%\opencode\notebook-studio-pre-p4d.html` | 221,559 bytes; `git hash-object --no-filters` = `4991bdc5...`, re-verified after the control run |
| App diff pre-P4-D blob -> candidate | **2 hunks, +300 / -29**, both inside the bus block (new lines 5375-5721) |

Note on the requested range: `4991bdc5` resolves to a **blob**
(`git cat-file -t` = `blob`), so `git diff 4991bdc5..HEAD` is not a valid commit
range. I diffed the blob directly (`git diff 4991bdc5 HEAD:scripts/notebook-studio.html`,
identical to `git diff 9fd51c4:scripts/... HEAD:scripts/...`) and separately
confirmed the commit tree. The two hunks begin at old line 5375 and end at old
line 5450; no byte outside the bus block changed.

Static scope checks on the candidate:

| Check | Result |
| --- | --- |
| New storage keys | Exactly one: `gemini_studio_bus_state_v2`. The only other `gemini_studio_*` keys are the unchanged channel name `gemini_studio_bus` and queue `gemini_studio_transfer_queue_v1`. |
| `new BroadcastChannel` occurrences | 1 (the unchanged `gemini_studio_bus`). |
| `window.__nb*` app hooks | 0. (`__nb_content__` in the HTML-export string is a pre-existing element id, not a hook.) |
| `.skip` / `.only` in tests | 0 across `tests/*.js`, `tests/*.mjs`, `tests/tools/*.mjs`. |
| Workspace `SCHEMA_VERSION` / storage envelope | Unchanged (`1`); the new `BUS_SCHEMA_VERSION = 2` is a wire-message field only. |
| Export / import / renderer / P3-A..E | No diff; P4-A/B/C regressions green (section 6). |
| Repo app blob after all mutant/probe runs | Re-verified `fffd580f...`, SHA-256 `AD2FA5...`, 237,826 bytes; working tree clean. |

---

## 3. Method

All runs used the committed app and committed spec unless `NB_APP_PATH` was set
explicitly for a control/mutant. Commands were run from
`C:\Git\notebook_studio` on Windows/PowerShell. No suite was run concurrently
with another. Playwright projects: Chromium + Firefox; origins: `file://` and
loopback HTTP (the same two `test.describe` blocks as the committed matrix).
Regressions were run one spec at a time with `--workers=4 --reporter=line`:

```text
npx playwright test tests/phase4-d-studio-bus.spec.js --workers=4
$env:NB_APP_PATH='...\notebook-studio-pre-p4d.html'; npx playwright test tests/phase4-d-studio-bus.spec.js --workers=4
npx playwright test <regression spec> --workers=4
npx playwright test --workers=4
npx playwright test tests/phase4-d-studio-bus.spec.js --workers=4 --repeat-each=5
npx playwright test tests/phase4-d-studio-bus.spec.js --project=chromium --grep "@file.*S5-19" --workers=4 --repeat-each=80
npx playwright test tests/phase1-rollback.spec.js --workers=4
npx playwright test --list
node tests/check-inline-syntax.mjs
node --check tests/phase4-d-studio-bus.spec.js
node --check tests/tools/bus-peer-probe.mjs
node tests/tools/bus-peer-probe.mjs scripts/notebook-studio.html <pinned notepad> notepad
```

Mutants were byte-copies of the candidate in
`%TEMP%\opencode\p4d-mutants\m1..m8.html`, each with one targeted edit, then run
through the same 24-test P4-D matrix via `NB_APP_PATH`. The repo blob was
re-verified after the mutant series.

---

## 4. Adversarial semantics review

### 4.1 Channel, queue and cap (unchanged)

`gemini_studio_bus`, `gemini_studio_transfer_queue_v1`, `STUDIO_APP = 'notebook'`
and the JSON-array shape are unchanged. `writeTransferQueue` still does
`slice(-BUS_QUEUE_LIMIT)` with `BUS_QUEUE_LIMIT = 10`; `readTransferQueue`
returns only arrays. Expired entries (`expiresAt <= now`) are filtered and the
filtered array is written back on read. v1 entries (no `expiresAt`) are
untouched. This is additive on the same channel/key.

### 4.2 Outbound v2 shape and validation

`buildBusTransfer` validates a non-empty string target and string content, then
rejects `content.length > 100000` with an explicit `content is N characters
(limit 100000)` error. `sendToStudio` builds before reading/writing the queue;
on error it toasts and logs, with no queue write and no broadcast. The message
has `schemaVersion:2, id, senderApp:'notebook', targetApp, title (default
'Untitled'), language, content, contentLength, timestamp, expiresAt =
timestamp + 600000, ackRequested:true`. `normalizeBusLanguage` maps
`md|markdown -> markdown`, `py|python3|python -> python`,
`js|node|nodejs|javascript -> javascript`, `yml|yaml -> yaml`,
`html|css|json|sql` pass through, and `text`/missing/unknown -> `markdown`.
The import path's own default is untouched.

### 4.3 Delivery and at-most-once

On receipt (broadcast, focus, boot) `handleIncomingTransfer` rejects acks,
requires `targetApp === 'notebook'`, and drops in recovery mode first. It
normalizes v1 payloads (`senderApp:'legacy'`, `expiresAt = timestamp + TTL`),
drops expired and oversized inbound messages (removing the queue entry), then
calls `deliverBusMessage`.

`deliverBusMessage` uses a per-tab in-flight map, checks the durable
`processed` set, checks for a foreign claim, writes its own claim, waits 60 ms,
then `confirmBusDelivery`. Confirm re-reads the claim and proceeds only if it
still owns it, inserts one cell, marks processed, removes the queue entry,
writes the ack durably, broadcasts the ack (no `targetApp`), and toasts
`Imported`. The `processed` branch re-acks and removes a stale queue entry
without inserting. The recovery guard and the missing-active-notebook path leave
the item queued, unacked and unprocessed.

I traced the failure paths required by the brief:

- **Double insert:** the 60 ms settle means only one tab can see itself as the
  final claim owner; the loser sees `processed` (or a foreign claim) and does
  not insert. No double insert was observed in any run, including the
  duplicate-ack failures.
- **Ack without insert:** the only acks are after a successful insert or in the
  `processed` branch for an id already inserted by this origin. The recovery and
  no-notebook paths return without acking.
- **Claim without settle:** a crash/leave between claim and confirm leaves a
  claim that `pruneBusState` expires after 5 s; the next retry can then deliver
  once.
- **False `Delivered`:** status starts `Sending ...`; the 3 s timeout settles on
  `Queued for <TARGET> (not yet acknowledged)` unless a live ack or a durable
  `acks[id]` exists. A local queue write is never treated as delivery.

### 4.4 The duplicate-ack path (finding QA-P4D-01)

The `processed` branch unconditionally calls `ackBusMessage`. If tab B's
receipt/confirm reads `processed[id]` written by tab A (or both tabs schedule a
confirm after both read before either claimed), B re-broadcasts the same ack.
The per-tab `busInFlight` guard only prevents a second ack **within one tab**;
it does not prevent a cross-tab re-ack. This is exactly the "one ack" contract
in handoff section 8.2. The sender's `settleBusAck` is idempotent and a v1
receiver ignores the ack, so the runtime impact is limited to a redundant
broadcast and a flaky assertion - but the commit message's "duplicate-ack edge
fixed" claim is not true across tabs.

### 4.5 v1 compatibility

A v1 message is accepted, normalized (`schemaVersion` added in the local
message, `senderApp:'legacy'`, default title/language/TTL) and deduped by id.
A v2 message keeps the six legacy fields, so the pinned v1 receivers insert
once and ignore the extra fields. The v2 ack has
`{schemaVersion, type:'ack', id, receiverApp, timestamp}` and no `targetApp`;
the v1 `payload.targetApp !== STUDIO_APP` guard rejects it. The live pinned
Notepad probe confirms the outbound direction (section 9).

### 4.6 Recovery and expiry

The recovery guard in `handleIncomingTransfer` (and the second guard in
`confirmBusDelivery`) leaves the item queued and unacked until recovery is
resolved; S5-20 then retries once. Expired inbound is dropped by
`handleIncomingTransfer` (and by the read-time filter); oversized inbound is
removed and logged. The 7-day processed/ack TTL allows a genuinely new id after
the TTL but blocks a replay during it.

---

## 5. Test integrity

- Both `file://` and loopback HTTP, Chromium and Firefox, fresh contexts;
  `trackErrors(...).expectNone()` on each row; no app test hooks.
- The `window.__busProbe` is installed by the spec via `addInitScript`, never by
  the app; it is a labeled test-side peer. It is a separate BroadcastChannel, so
  it observes both the page's own ack broadcasts and the other tab's (verified
  independently: a second BroadcastChannel in the same document receives a
  message posted by a sibling BroadcastChannel).
- No `.skip`/`.only`; no fixed sleeps. The 3 s ack timeout is waited with
  `expect.poll` on the toast, not `waitForTimeout`.
- The spec asserts exact status strings (`Sending ...`, `Delivered to NOTEPAD`,
  `Queued for NOTEPAD (not yet acknowledged)`) and queue/state contents rather
  than only toasts.
- S5-19's focus replay runs when the queue is already empty after delivery, so
  on its own it does not exercise the `processed` dedupe; S5-21 does (confirmed
  by mutant m4). This is a test-strength note, not a failure.

---

## 6. Test evidence

| Check | Result |
| --- | --- |
| P4-D matrix, Chromium + Firefox, file + http | **24/24 passed** (12 Chromium, 12 Firefox; 12 file, 12 http) |
| Negative control, byte-exact P4-C app | **24/24 failed**; every row on every combination (table in section 7) |
| P1 import + persistence | **232/232** (`phase1-import` 52, `phase1-persistence` 180) |
| P2-A | **82/82** (`phase2-qa-strengthening` 28, `phase2-security` 54) |
| P2-B isolation | **66/66** |
| P3-F static guards | **6/6** |
| P4-A | **36/36** |
| P4-B | **28/28** |
| P4-C | **16/16** |
| Stability, P4-D `--repeat-each=5`, 4 workers (run 1) | **116 passed / 4 failed** - all 4 Firefox `fonts.gstatic.com` CORS console errors (external CDN noise, not P4-D) |
| Stability, P4-D `--repeat-each=5`, 4 workers (run 2) | **119 passed / 1 failed** - Chromium `S5-19 @file`, duplicate ack (QA-P4D-01) |
| Targeted S5-19, Chromium `@file`, `--repeat-each=80` | **78 passed / 2 failed** - both duplicate ack (`Expected length 1, received 2`); insert count stayed 1 |
| Full committed matrix, 4 workers (run 1) | **617 passed / 7 failed** - all 7 Firefox `fonts.gstatic.com` CORS console errors in P4-D rows |
| Full committed matrix, 4 workers (run 2) | **624/624 passed** (6.7 m) |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **624 tests in 16 files** |
| Inline script syntax | **OK, 194,628 chars** |
| Spec probe parse (`node --check`) | **OK** |
| `git diff --check` (working tree and pre-P4-D blob -> candidate) | **clean** |

The two stability runs did **not** reproduce the committed `120/120`: run 1 is
environmental, run 2 is the duplicate ack. The full matrix passed on the second
run, confirming the first run's failures were external font-fetch noise; the
font dependency is pre-existing and `trackErrors` does not allow those console
errors.

---

## 7. Negative control

Control app: the byte-exact P4-C final blob `4991bdc5...` (221,559 LF bytes;
temp copy hash `D0947DA...`, re-verified `git hash-object --no-filters` =
`4991bdc5...`). Command exactly as section 3 with `NB_APP_PATH`; environment
removed afterwards.

| Row | Chromium file | Chromium http | Firefox file | Firefox http | Verdict |
| --- | --- | --- | --- | --- | --- |
| S5-17 outbound v2 shape / size | fail | fail | fail | fail | 4/4 failed |
| S5-18 ack-gated status | fail | fail | fail | fail | 4/4 failed |
| S5-19 one insertion / two tabs | fail | fail | fail | fail | 4/4 failed |
| S5-20 recovery retry | fail | fail | fail | fail | 4/4 failed |
| S5-21 restart / expiry / TTL | fail | fail | fail | fail | 4/4 failed |
| S5-22 legacy v1 both ways | fail | fail | fail | fail | 4/4 failed |
| **Total** | **6/6** | **6/6** | **6/6** | **6/6** | **24/24 failed** |

No row is pre-green on the control; the control is stronger than the P4-A/B/C
controls because every row depends on the new v2/ack/dedupe behavior.

---

## 8. Independent mutants

Each mutant is a single targeted edit to a TEMP copy of the candidate; each was
run through the full 24-test P4-D matrix. "Caught" means at least one row
failed; the listed rows are the ones that failed, on all four combinations
unless stated.

| # | Mutation | Result | Rows that catch it |
| --- | --- | --- | --- |
| a | Drop `schemaVersion` and `contentLength` from `buildBusTransfer` | **8 failed / 16 passed** | S5-17 (4/4), S5-22 (4/4) |
| b | Remove the 100,000-char outbound check | **4 failed / 20 passed** | S5-17 (4/4) |
| c | Toast `Delivered` immediately on send | **4 failed / 20 passed** | S5-18 (4/4) |
| d | Remove the `processed` checks in `deliverBusMessage` and `confirmBusDelivery` | **4 failed / 20 passed** | S5-21 (4/4) |
| e | Insert on receipt without claim/settle (no claim wait) | **4 failed / 20 passed** | S5-19 (4/4) |
| f | Remove both recovery guards | **4 failed / 20 passed** | S5-20 (4/4) |
| g | Stop pruning expired queue items on read | **24 passed** | **SURVIVOR** |
| h | Send the ack with a `targetApp` | **24 passed** | **SURVIVOR** |

Notes:

- (d) S5-19 did not catch the removed `processed` check because its focus replay
  reads an already-empty queue; S5-21's re-seeded queue does catch it. The
  at-most-once behavior is still protected by the durable `processed` set in the
  real code (the `processed` row in S5-21).
- (g) survives because the receive-time `expiresAt` check in
  `handleIncomingTransfer` removes the expired item and returns, so S5-21's
  "expired item is dropped, queue empty, state null" still holds. The read-time
  prune is therefore not distinguished by any row (QA-P4D-03).
- (h) survives because S5-22 builds its ack fixture in the test
  (`const ack = { ... }`) and asserts `ack.targetApp === 'notepad'`; it never
  inspects the app's emitted ack. The real ack is correct today (no
  `targetApp`), but a regression adding one would pass the spec (QA-P4D-02).
- The repo blob was re-verified after the series: `fffd580f...` / `AD2FA5...`,
  working tree clean.

---

## 9. Real-peer probe and document comparison

Probe command (pinned Notepad file extracted at `690cfc8`; blob
`5c30b632...`, SHA-256 `CD5B49DF...`, 147,840 LF bytes, unchanged after the
probe):

```text
node tests/tools/bus-peer-probe.mjs scripts/notebook-studio.html <TEMP>\opencode\p4d-protocol\notepad-studio-pinned.html notepad
```

Observed (exit 0), identical to protocol Addendum A:

```json
{
  "peerTarget": "notepad",
  "tabsBefore": 3,
  "tabsAfter": 4,
  "activeTitle": "javascript_cell.txt",
  "content": "console.log(\"BUS-PROBE\");",
  "senderStatus": "Queued for NOTEPAD (not yet acknowledged)",
  "tabsAfterFocus": 4,
  "queueAfterDelivery": "[]",
  "passed": true
}
```

This confirms one real insertion in the pinned v1 peer, exact content, a focus
replay that inserted nothing, the shared queue consumed, and a truthful
`Queued...` sender status (a v1 peer never acks). `git rev-parse
690cfc8:scripts/notepad-studio.html` still returns `5c30b632...`; the peer
working tree has only its pre-existing untracked audit file.

Document checks:

- Markdown Studio excerpt (pinned `92b635c`, blob `567402aa...`, SHA-256
  `759C2A95...`, 237,594 bytes) and Notepad Studio excerpt (pinned `690cfc8`,
  blob `5c30b632...`, SHA-256 `CD5B49DF...`, 147,840 bytes) match the files at
  the pinned commits line for line, including the default-language and toast
  lines.
- The diff table (channel/key, cap/shape, fields, defaults, status timing,
  receive filter, removal timing, insertion, duplicate behavior, two-tab
  behavior, failure handling, expiry/ack) is accurate against the three files.
- The Notebook excerpt in section 2.1 is behaviorally accurate but **not
  literally verbatim**: it abbreviates `readTransferQueue`/`writeTransferQueue`
  and omits `sendCellToNotepad` and the scroll-into-view block, while section 5
  says the excerpts are verbatim (QA-P4D-04). The two peer excerpts are
  verbatim.
- Addendum A matches the probe output above, including `tabsBefore: 3`.
- The one new storage key `gemini_studio_bus_state_v2` is documented in handoff
  section 3.4 and record section 4.2. The channel and queue key are unchanged in
  the document and the code. Section 3.4's bucket list mentions
  `{processed, acks}` only; the code and record also use a `claims` bucket
  (QA-P4D-04, wording only).

---

## 10. Findings

### QA-P4D-01 (Medium - intermittent cross-tab duplicate ack; S5-19 "one ack" violated)

**Evidence:** targeted `--project=chromium --grep "@file.*S5-19"
--repeat-each=80` produced **2 failures** (`Expected length: 1`, `Received
length: 2`; received arrays contain two
`{id:"two-tabs-1", receiverApp:"notebook", type:"ack"}` objects, timestamps
identical or 1 ms apart). The second stability run reproduced it once
(119/120). In both failures the insert assertion (`inserted` length 1) had
already passed, so delivery stayed at most once.

**Cause:** `confirmBusDelivery` (and `deliverBusMessage`) unconditionally
re-ack in the `processed` branch. If tab B reads the `processed` record written
by tab A, or both tabs schedule a confirm after both read before either wrote a
claim, B broadcasts a second ack for the same id. `busInFlight` is per tab only.

**Impact:** no duplicate insert, and the sender's `settleBusAck` is idempotent
(the first ack deletes the pending entry), so user-visible delivery status is
unaffected. But it contradicts handoff section 8.2 ("one ack"), the
implementation record's "no duplicate ack" claim, and makes the committed
`120/120` stability evidence non-reproducible.

**Recommendation:** suppress the re-ack when `state.acks[id]` already exists
and/or only re-ack from `processed` when the record was written by this tab;
or amend S5-19/8.2 to require at least one idempotent ack and accept duplicate
acks. Re-run S5-19 at a high repeat count.

### QA-P4D-02 (Low - S5-22 does not exercise the app's real ack shape)

**Evidence:** mutant (h), adding `targetApp: 'notepad'` to `ackBusMessage`, is
**not caught** (24/24 pass). S5-22 builds its own ack literal and evaluates
`ack.targetApp === 'notepad'`, so it cannot observe a regression in the app's
emitted ack.

**Impact:** the protocol claim "the ack has no `targetApp` so v1 receivers
ignore it" is currently true in the code but untested end-to-end. Test-coverage
gap, not an application defect.

**Recommendation:** capture the real ack via the probe (S5-19 already records
acks) and assert `targetApp` is absent; or feed a received app ack through the
v1 receiver double and assert it inserts nothing.

### QA-P4D-03 (Low - removing read-time expiry pruning is not caught)

**Evidence:** mutant (g), removing the `readTransferQueue` expired-entry filter
and write-back, is **not caught** (24/24 pass). S5-21's expired item is still
dropped and removed by `handleIncomingTransfer`'s `expiresAt` check on boot.

**Impact:** no wrong delivery was observed; the receive-time check is a second
guard. But the handoff's "pruned on read" behavior and the S5-21 label "dropped
on read" are not independently verified, and a peer reading the shared queue
without the notebook receive path could see an expired entry.

**Recommendation:** assert pruning on a read that is not followed by a delivery
(for example, inspect the queue after a send that triggers `readTransferQueue`
with a pre-seeded expired entry), or state that receive-time filtering is the
load-bearing behavior and the read filter is belt-and-suspenders.

### QA-P4D-04 (Informational - protocol section 2.1 "verbatim" wording and storage-bucket wording)

The Markdown and Notepad excerpts are verbatim. The Notebook 2.1 excerpt is a
condensed excerpt (abbreviated queue helpers, `sendCellToNotepad` omitted) while
section 5 says all section 2 excerpts are verbatim. Separately, handoff section
3.4 lists the new key's content as `{processed, acks}`; the code and record
4.2 also store `claims`. Behavior is accurately described; only the wording is
imprecise. No code change required.

### QA-P4D-05 (Informational - external font fetch can fail unrelated tests)

The first full-matrix run was 617/624 and the first stability run 116/120, with
all failures being Firefox `fonts.gstatic.com` CORS/console errors caught by
`trackErrors(...).expectNone()`. The second full run was 624/624. This is a
pre-existing offline/parallel-CDN fragility, not a P4-D defect, but the
committed "624/624" and "120/120" figures are not deterministic in this
environment. Consider allowing the font-CDN noise in `trackErrors` or
self-hosting fonts.

### QA-P4D-06 (Informational - normalization/cap/size-inbound coverage is thin)

S5-17 exercises only `javascript` normalization; the `md`, `py/python3`,
`node/nodejs`, `yml/yaml`, `html/css/json/sql` and `text/missing/unknown ->
markdown` mappings are not asserted, so a language-mapping mutant would survive.
The 10-item cap, the 3 s timeout value, target/title validation and the
oversized-inbound drop path are implemented but not directly asserted by
S5-17..S5-22. These are coverage gaps, not observed defects.

---

## 11. Residuals and limitations

- The claim/settle single-winner protocol is best-effort over localStorage (no
  CAS) and is guaranteed only within one origin/browser profile; the durable
  `processed` set is the at-most-once authority. Cross-origin, cross-browser and
  distributed delivery are out of scope.
- A v1 peer is a valid receiver but does not ack; its deliveries intentionally
  stay `Queued...`.
- Inbound messages over the size limit are dropped and logged; the outbound
  check is the primary gate.
- Ack trust is same-origin trust: a same-origin peer could ack without
  delivering. The bus is an integration surface, not an authenticated channel.
- The external font-CDN noise (QA-P4D-05) can make otherwise-green rows fail in
  this environment.
- QA-P4D-01 is the only functional-contract finding; it must be resolved or the
  spec amended before G4. QA-P4D-02/03 are test-side remediation.

---

## 12. Gate G4 and verdict

**Gate G4 is not declared.** P4-D contributes the Studio Bus v2 schema,
size/expiry limits, ack-gated truthful status, durable claim/processed
at-most-once delivery, recovery retry and v1 compatibility evidence, plus the
pinned real-peer probe. P4-E (failure UX / HTML reopen) and P4-F (static guards
/ final package) remain.

**P4-D verdict: PASS WITH FINDINGS.** The implemented behavior is correct for
delivery (no duplicate insert, no ack without an insert, no claim without a
settle, no false `Delivered`), all 24 P4-D combinations and all requested
regressions pass, the control is 24/24 failed, 6 of 8 mutants are caught, and
the pinned peer probe matches the record. The batch is not clean because
QA-P4D-01 (cross-tab duplicate ack) makes the S5-19 "one ack" row and the
`120/120` stability claim non-reproducible; QA-P4D-02/03 are test-coverage
gaps. These are documented for the independent auditor.

---

## 13. Committed artifact

This report is the only file added by this review:

```text
git add docs/audit/Notebook_Studio_Phase4D_QAQC.md
git commit -m 'QA/QC (independent): Phase 4 P4-D Studio Bus report'
```

No app, test, tool, handoff, record, protocol, cycle-log, prior-report or
fixture file was modified. Nothing was pushed, merged, reset, cleaned, stashed
or switched.

---

## 14. Addendum (2026-12-04) - QA-P4D-01..04/06 closure on `15da726`

**Status: QA-P4D-01, QA-P4D-02, QA-P4D-03, QA-P4D-04 and QA-P4D-06 are
CLOSED; QA-P4D-05 remains an informational environmental note. The P4-D verdict
is amended to PASS.** The historical findings in section 10 are retained
unchanged. Gate G4 is still not declared: P4-E and P4-F remain.

The remediation commit was reviewed independently, from the app bytes and the
test bytes, not from the record. All evidence below was produced on the final
build after the commit; no assertion was accepted from the record.

### A1. Submission and identity

| Item | Value |
| --- | --- |
| Remediation commit | `15da726176679b60f15b81283c465a95a84dbf1c` ("Phase 4 P4-D QA remediation: winner-only ack, real-ack/pruning/oversize coverage (QA-P4D-01..06)") |
| Parent | `806bf32` (this report); previous app `ad933a5` / blob `fffd580f` |
| Final app blob | `8fe4e8e4514c6712019001b5fae00ceb8d778ed2` |
| Final app SHA-256 (CRLF) | `3D2AF717CB5155D2450AD1B360C66F7D6CB1C755B5CCA8A6A69388376BDE88D2` |
| Bytes / CRLF / lines | **238,242 / 5,945 / 5,946** |
| Commit file set | app, P4-D spec, and four docs (cycle log, protocol, handoff, record). This QA report was **not** touched by `15da726`. |
| App diff vs reviewed build | `git diff 806bf32..15da726 -- scripts/notebook-studio.html`: **2 hunks, +10 / -4**, both in the ack authority only. |
| Repo blob after all tests/mutants | Re-verified `8fe4e8e...` / `3D2AF7...`; working tree clean. |

### A2. Change under review

- **App (ack authority only).** In `deliverBusMessage`'s early processed path,
  the queue is read first and the re-ack is now conditional on a durable queue
  entry still existing (`if (queued) ackBusMessage(message)`). In
  `confirmBusDelivery`'s processed branch, the re-ack was removed entirely
  ("this tab lost the race and the winner already acked"). The claim/settle,
  processed marking, insertion, queue removal and recovery logic are unchanged.
- **Tests.** S5-17 now drives the real language control to `text` and asserts
  `markdown`, then sends past the cap and asserts 10 entries with the oldest
  dropped. S5-21 seeds one expired and one fresh **foreign-target** entry and
  asserts only the expired one is pruned on read, then seeds an inbound
  100,001-character message and asserts it is removed, logged
  (`Rejected oversized transfer over-1`) and not inserted. S5-22 captures the
  app's **real** ack, asserts its exact key set
  (`id,receiverApp,schemaVersion,timestamp,type`, no `targetApp`) and feeds that
  ack to the v1 receiver guard, which inserts nothing.
- **Docs.** Protocol 2.1 is labeled a condensed excerpt; protocol Addendum B and
  handoff Addendum E document the transient `claims` bucket; record 4.9 records
  the closure and final identity. The one-new-key and unchanged channel/queue
  claims still hold.

### A3. QA-P4D-01 (duplicate ack) - CLOSED

- Final build, S5-19 stress **Chromium, both origins, `--repeat-each=40`:
  80/80 passed** (55.3 s). This reproduces the coder's figure and is the
  direct replacement for the previously failing 78/80 run.
- Independent mutant (c): restoring the `ackBusMessage` call in the
  `confirmBusDelivery` processed branch (on a byte-copy of the final app) gives
  **39 passed / 1 failed in 40** Chromium `@file` runs. The failure is the
  original assertion: `Expected length: 1`, `Received length: 2`, two
  `{id:"two-tabs-1", type:"ack"}` broadcasts. The insert assertion had already
  passed, so the mutant reproduces the duplicate ack without a duplicate
  insert. This proves the removed line was the cause and that the new
  winner-only ack path is load-bearing.
- No duplicate-ack failure was observed in the final build's 80-run stress,
  the 24-test matrix, the 120-run stability series or the 624-test full matrix.

### A4. QA-P4D-02 (real ack shape) - CLOSED

- S5-22 now observes the app's emitted ack (the probe's captured ack for the v1
  message) rather than a hand-built literal. It asserts the exact key set and
  that `targetApp` is undefined, then runs the v1 guard over that real object
  and asserts zero insertions.
- Independent mutant (a): adding `targetApp: 'notepad'` to `ackBusMessage` on a
  byte-copy of the final app makes **S5-22 fail 4/4** (Chromium/Firefox x
  file/http). The failure is the key-set assertion (extra `targetApp`) and the
  v1 guard would insert; the regression is now caught.

### A5. QA-P4D-03 (read-time pruning) - CLOSED

- S5-21's new context seeds
  `[foreign-expired (targetApp:'notepad', expiresAt:now-1s), foreign-fresh
  (targetApp:'notepad')]`. The notebook app never handles the foreign target,
  so only the read-time prune can remove the expired entry. It asserts
  `remaining == ['foreign-fresh']` and one cell (no delivery).
- Independent mutant (b): removing only the `readTransferQueue` expired-entry
  filter/write-back (leaving the receive-time `expiresAt` check intact) makes
  **S5-21 fail 4/4**. The failure is at the new line-422 assertion with
  `Received` containing `"foreign-expired"` and `"foreign-fresh"` where only
  `"foreign-fresh"` was expected. This distinguishes read-time pruning from the
  receive-time expiry check, which the old row could not do.

### A6. QA-P4D-06 (coverage) - CLOSED

The three concrete gaps are now asserted and independently shown to be
load-bearing on byte-copies of the final app:

| Added assertion | Mutant | Result |
| --- | --- | --- |
| `text` language transfers as `markdown` (S5-17) | `normalizeBusLanguage` fallback changed from `markdown` to `python` | S5-17 **4/4 failed** (`Expected: "markdown"`, `Received: "python"`) |
| 10-item queue cap, oldest dropped (S5-17) | `slice(-BUS_QUEUE_LIMIT)` changed to `slice(-100)` | S5-17 **4/4 failed** (`Expected length: 10`, `Received length: 11`) |
| Inbound oversized removed/logged/not inserted (S5-21) | inbound `content.length > BUS_MAX_CONTENT_CHARS` block removed | S5-21 **4/4 failed** (`Expected: 1`, `Received: 2`) |

The exact 3 s timeout value and the full alias enumeration
(`md`, `py/python3`, `node/nodejs`, `yml/yaml`, `html/css/json/sql`, missing/
unknown) remain unasserted; these are minor informational coverage notes, not
observed defects, and the concrete QA-P4D-06 gaps are closed.

### A7. QA-P4D-04 (documentation) - CLOSED

- Protocol section 2.1 now says "Condensed excerpt (comments and formatting
  omitted; the peers below are quoted verbatim)"; the Markdown and Notepad
  excerpts remain verbatim and were re-checked against the pinned files.
- Protocol Addendum B and handoff Addendum E document the transient `claims`
  bucket and its 5 s prune alongside the 7-day `processed`/`acks` buckets.
- Record 4.2/4.9 and the docs agree that `gemini_studio_bus_state_v2` is the
  only new key and the channel/queue key are unchanged. The wording finding is
  closed.

### A8. QA-P4D-05 (external font/network noise) - REMAINS NOTED

This is not an application finding and no code change was expected. During this
re-verification the first targeted-row attempt failed four Chromium rows only on
`net::ERR_NAME_NOT_RESOLVED` resource console errors; the clean rerun was
16/16. The single stability and full-matrix runs were clean (120/120 and
624/624), but the dependency on external CDNs remains an environmental
fragility. QA-P4D-05 stays in the report as an informational note.

### A9. Re-verification evidence (final build)

| Check | Result |
| --- | --- |
| S5-17/S5-19/S5-21/S5-22, both browsers x both origins | **16/16 passed** (after one DNS-noise retry) |
| S5-19 stress, Chromium, file + http, `--repeat-each=40` | **80/80 passed** |
| P4-D matrix, 4 workers | **24/24 passed** |
| Negative control, byte-exact P4-C blob `4991bdc5` (hash re-verified) | **24/24 failed**; every row 4/4 |
| Stability `--repeat-each=5`, 4 workers | **120/120 passed** |
| Full committed matrix, 4 workers | **624/624 passed** |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **624 tests in 16 files** |
| Inline script syntax | **OK, 195,044 chars** |
| Spec/probe parse; `git diff --check` | **OK / clean** |
| Real pinned-Notepad peer probe | **exit 0**; 3 -> 4 tabs, focus stays 4, exact content, sender `Queued for NOTEPAD (not yet acknowledged)`, queue `[]`; pinned blob `5c30b632...` / SHA-256 `CD5B49DF...` unchanged |

### A10. Independent mutant summary (final call)

| Mutant | Expected discriminator | Observed |
| --- | --- | --- |
| (a) ack carries `targetApp:'notepad'` | S5-22 real-ack key set | **4/4 failed** |
| (b) remove read-time pruning only | S5-21 foreign-entry prune | **4/4 failed** |
| (c) restore processed-branch re-ack | S5-19 duplicate ack | **1 failed / 39 passed** (Chromium @file, 40 runs); two acks, one insert |
| extra: text fallback -> `python` | S5-17 text->markdown | **4/4 failed** |
| extra: queue cap 100 | S5-17 10-item cap | **4/4 failed** |
| extra: remove inbound oversize check | S5-21 oversize rejection | **4/4 failed** |

All mutants were built in TEMP copies; the repository app blob stayed
`8fe4e8e...` / `3D2AF7...` and the tree stayed clean after the series.

### A11. Amended verdict

**P4-D QA/QC verdict: PASS.** All actionable findings are closed with independent
evidence: the duplicate ack is gone at 80/80 and its reintroduction is caught;
the real ack shape and the read-time prune are now discriminating and their
mutants fail 4/4; the text/cap/oversize assertions are load-bearing; and the
documentation matches the implementation. The full matrix is 624/624, stability
is 120/120, the control is 24/24 failed, and the pinned peer probe is unchanged.
QA-P4D-05 remains an environmental note only.

**Gate G4 is still not declared by this report.** P4-E (failure UX / HTML
reopen) and P4-F (static guards / final package) remain; the gate decision
belongs to the independent auditor.

### A12. Committed artifact

Only this report is modified by this addendum:

```text
git add docs/audit/Notebook_Studio_Phase4D_QAQC.md
git commit -m 'QA/QC (independent): Phase 4 P4-D QA-P4D-01..06 closure'
```

No app, test, tool, handoff, record, protocol, cycle-log, prior-report or
fixture file was modified. Nothing was pushed, merged, reset, cleaned, stashed
or switched.

---

## 15. Addendum (2026-12-04) - AUD-P4D-01/02 closure on `281f2aa`

**Status: AUD-P4D-01 and AUD-P4D-02 are CLOSED from QA's side; the P4-D verdict
remains PASS.** The historical QA findings in sections 10 and 14 are retained
unchanged. Gate G4 is still not declared: P4-E and P4-F remain.

This addendum verifies the remediation commit from the app, test and probe bytes,
not from the implementation record. All evidence below was produced on the final
build after the commit.

### B1. Submission and identity

| Item | Value |
| --- | --- |
| Remediation commit | `281f2aae6118097f0f85751947f7858a3b80e942` ("Phase 4 P4-D auditor remediation: winner-only replay ack, malformed-entry prune (AUD-P4D-01/02)") |
| Parent | `583249a` (independent auditor decision); previous app `15da726` / blob `8fe4e8e` |
| Final app blob | `69a5cfc4e5e90b14a899f91672e008809096cb66` |
| Final app SHA-256 (CRLF) | `C34CC2F85683D577AE3C91BB7BA6E8E0C51B70BA5B4B4B9875375E8619565F31` |
| Bytes / CRLF / lines | **238,857 / 5,958 / 5,959** |
| Commit file set | app, P4-D spec, implementation record, cycle log. **No `docs/audit` file changed**; this report was not touched (`git diff 583249a..281f2aa -- docs/audit` and `git diff dc38689..281f2aa -- docs/audit/Notebook_Studio_Phase4D_QAQC.md` are both empty). |
| App diff vs `583249a` | **2 hunks, +26 / -13**, only the replay ack and the malformed-entry prune. |
| Repo blob after all tests/mutants | Re-verified `69a5cfc4...` / `C34CC2F8...`; working tree clean. |

### B2. Change under review

- **AUD-P4D-01 (app).** `deliverBusMessage`'s early processed path now only
  removes the stale queue entry and returns; it never calls `ackBusMessage`.
  The winner's delivery ack (written and broadcast after the insert) is the only
  ack. If the winner crashed after the processed write but before the ack, the
  sender truthfully stays `Queued...`; no false `Delivered` is produced. The
  claim/settle, insert, processed marking and queue removal are unchanged.
- **AUD-P4D-02 (app).** `checkPendingTransfers` now scans the queue once: it
  keeps foreign-target entries, drops `type:'ack'` entries, drops malformed
  notebook-target entries (missing/empty string `id` or non-string `content`)
  with one `Dropped invalid queued transfer (missing id or content)` log, and
  rewrites the queue if anything was dropped. A following valid notebook entry
  is still delivered. Foreign/malformed entries are left for their owning app.
- **Tests.** S5-19 now restores the processed id's queue entry after the normal
  delivery, focuses both tabs, and asserts the cell count is unchanged, the
  queue is empty, and the ack count for that id is still exactly 1. S5-21 seeds
  a missing-id entry and a non-string-content entry ahead of a valid entry and
  asserts the valid one delivers, the invalids are gone after one boot, a focus
  replay inserts nothing and does not log again, and the queue is empty.

### B3. AUD-P4D-01 (replay-edge duplicate ack) - CLOSED

- **Committed replay row:** S5-19 passes **4/4** in the matrix (Chromium and
  Firefox, file and HTTP). Its new segment restores `[msg]` after
  `processed[msg.id]` exists, dispatches `focus` in both tabs, polls the queue
  to 0, and asserts `acks.filter(id === msg.id)` is still 1 with the cell count
  unchanged.
- **Auditor-probe reproduction (100/100):** I reran the exact scenario at high
  repeat - Chromium `@file`, `--repeat-each=100` - and got **100/100 passed**,
  each iteration asserting one cell and exactly one ack after the two-tab
  replay. This directly counters the auditor's 100/100 duplicate-ack probe on
  the old build.
- **Stress:** Chromium file+http `--repeat-each=40` = **80/80 passed**.
- **Independent mutant (a):** restoring `ackBusMessage(message)` in the early
  processed path (byte-copy of the final app) makes **S5-19 fail 4/4**. The
  failure is at the replay assertion (`> 322`) with `Expected length: 1`,
  `Received length: 2` - exactly the removed line's defect. The insert
  assertions still pass, so the mutant reproduces the ack redundancy without a
  duplicate insert.

### B4. AUD-P4D-02 (malformed queued entries) - CLOSED

- **Committed row:** S5-21 passes **4/4** (Chromium/Firefox x file/HTTP) with
  the new malformed-entry block: `noId` (missing `id`), `badContent` (content
  `42`), then `good-after-invalid`. It asserts 2 cells (the original + the good
  entry), a focus replay still 2 cells, an empty queue after the first boot
  rewrite, and the `Dropped invalid queued transfer` log text.
- **Independent mutant (b):** reverting `checkPendingTransfers` to the previous
  plain `readTransferQueue().filter(...).forEach(handleIncomingTransfer)` (no
  malformed prune, byte-copy of the final app) makes **S5-21 fail 4/4**. The
  failure is at the new `readQueue(invalid)` assertion (`> 472`) because the two
  invalid entries remain in the queue; the log-text assertion would also fail.
- Behavior after the fix: the invalid entries are removed once with one log
  line each, a focus replay cannot re-log them, and the following valid entry
  still delivers exactly once.

### B5. Re-verification evidence (final build)

| Check | Result |
| --- | --- |
| S5-17/S5-18/S5-19/S5-20/S5-21/S5-22, both browsers x both origins | **24/24 passed** (each row 4/4) |
| S5-19 replay stress, Chromium file + http, `--repeat-each=40` | **80/80 passed** |
| S5-19 replay, Chromium `@file`, `--repeat-each=100` | **100/100 passed** (one cell, one ack) |
| Negative control, byte-exact P4-C blob `4991bdc5` (hash re-verified) | **24/24 failed**; every row 4/4 |
| Stability `--repeat-each=5`, 4 workers | **120/120 passed** |
| Full committed matrix, 4 workers | **624/624 passed** |
| Rollback compatibility | **2/2 passed** |
| `npx playwright test --list` | **624 tests in 16 files** |
| Inline script syntax | **OK, 195,659 chars** |
| Spec parse / `git diff --check` | **OK / clean** |
| Real pinned-Notepad peer probe | **exit 0**; 3 -> 4 tabs, focus stays 4, exact content, `Queued for NOTEPAD (not yet acknowledged)`, queue `[]`; pinned blob `5c30b632...` unchanged |

### B6. Record and documentation consistency

- Record section **4.10** exists and describes the winner-only replay ack, the
  one-log malformed prune, the S5-19/S5-21 additions and the final identity. It
  matches the code and tests I read.
- Record 4.5 row descriptions for S5-19 and S5-21 now state the replay and
  malformed-entry behavior; the evidence table records 120/120, 624/624,
  195,659 chars and the final blob, all independently reproduced here.
- The cycle-log entry describes the same two changes and the final identity.
- The auditor decision (`583249a`) and the prior QA report (`dc38689`) were not
  modified by `281f2aa`; the only changed files are the app, the spec, the record
  and the cycle log.

### B7. Amended verdict

**P4-D QA/QC verdict: PASS (unchanged).** AUD-P4D-01 is closed by the
winner-only replay ack: the auditor's two-tab processed+queue replay now yields
exactly one ack (100/100), and restoring the old ack fails S5-19 4/4. AUD-P4D-02
is closed by the one-shot malformed-entry prune: S5-21 passes 4/4, and removing
the prune fails it 4/4. The full matrix is 624/624, stability 120/120, the
control 24/24 failed, and the pinned peer probe is unchanged. QA-P4D-05 remains
an environmental note only.

**Gate G4 is still not declared by this report.** P4-E (failure UX / HTML
reopen) and P4-F (static guards / final package) remain; the gate decision
belongs to the independent auditor.

### B8. Committed artifact

Only this report is modified by this addendum:

```text
git add docs/audit/Notebook_Studio_Phase4D_QAQC.md
git commit -m 'QA/QC (independent): Phase 4 P4-D AUD-P4D-01/02 closure'
```

No app, test, tool, handoff, record, protocol, cycle-log, auditor-decision,
prior-report or fixture file was modified. Nothing was pushed, merged, reset,
cleaned, stashed or switched.
