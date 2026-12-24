# Notebook Studio — Phase 4 P4-D independent auditor decision (Studio Bus v2 and at-most-once delivery)

Auditor: independent (spawned reviewer; not the P4-D coder, QA/QC reviewer or prior-phase auditor). Date:
2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`dc38689a1db46095a174dba14cd3b88a93ee6d03` ("QA/QC (independent): Phase 4 P4-D QA-P4D-01..06
closure"), on top of `15da726` (QA remediation), `806bf32` (QA report), `ad933a5` (P4-D), `49d24ec`
(pinned cross-studio comparison), and the P4-C final baseline (`9fd51c4`, app blob `4991bdc5...`).
origin/wp/phase1 is `b2883f5` (Phase 3 pushed). Gate G4 is not declared. The working tree was clean at
the start and end of the audit; the only repository change made by this review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §7 and Gate G4;
`docs/remediation/Notebook_Studio_Phase4_Handoff.md` §3.4, §8 and Addendum E;
`docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md` (including Addenda A/B);
`docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` §4 (including §4.9);
`docs/audit/Notebook_Studio_Phase4D_QAQC.md` (including its amended PASS); the P4-D cycle-log entries;
and the pinned peers.

**P4-D decision: PASS (approved with non-blocking findings AUD-P4D-01/02).** The v2 bus keeps the
released channel, queue key and JSON-array shape; adds one private state key; validates outbound
messages and the 100,000-character limit; gates delivery status on a durable/observed ack; normalizes
and dedupes v1 messages; leaves failed/recovery deliveries queued; and inserts at most once in the
normal and stress paths. One cross-tab replay edge can emit a redundant ack (AUD-P4D-01), and malformed
queued entries are logged but not removed (AUD-P4D-02); both are non-blocking because neither produces
a duplicate insert or a false `Delivered` status, and the sender settles an ack idempotently.

**Gate G4: NOT DECLARED.** P4-D contributes the bus versioning, dedupe/claim, ack, expiry and v1
compatibility evidence. P4-E (failure UX/HTML reopen) and P4-F (static guards/final package) remain,
and the declaration belongs to the independent auditor after the full G4 evidence exists.

---

## 1. Reviewed submission and identity

| Item | Independently verified value |
| --- | --- |
| HEAD | `dc38689a1db46095a174dba14cd3b88a93ee6d03` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `8fe4e8e4514c6712019001b5fae00ceb8d778ed2` |
| App SHA-256 (CRLF working tree) | `3D2AF717CB5155D2450AD1B360C66F7D6CB1C755B5CCA8A6A69388376BDE88D2` |
| Bytes | **238,242** |
| CRLF pairs | **5,945** |
| Lines | **5,946** |
| P4-C baseline | commit `9fd51c4`, app blob `4991bdc5844e6858b0eb875545e517f6e01d699d` |
| Pre-P4-D control | `%TEMP%\opencode\notebook-studio-pre-p4d.html`, blob `4991bdc5...`, 221,559 LF bytes, `git hash-object --no-filters` verified |
| `git diff 9fd51c4..HEAD -- scripts/notebook-studio.html` | 306 insertions / 29 deletions, confined to the Studio Bus section |

The app diff contains only the bus section: the v2 constants and helpers, `readTransferQueue` /
`writeTransferQueue`, the private state buckets, language normalization, outbound validation,
ack/status handling, `handleIncomingTransfer`, `deliverBusMessage` / `confirmBusDelivery`, and
ack/queue helpers. Explicit no-change checks (diff plus source inspection):

- No export/import, renderer, P3-A..E lifecycle, output persistence or workspace `schemaVersion` change.
- Exactly one new storage key: `gemini_studio_bus_state_v2`. `gemini_studio_bus` and
  `gemini_studio_transfer_queue_v1` are unchanged; the queue remains a JSON array capped at 10.
- Exactly one `new BroadcastChannel` construction remains (`gemini_studio_bus`).
- No app test hook (`window.__*`, `data-test`, `NB_APP_PATH` branch or equivalent). The P4-D spec has
  no `.only`, `.skip`, `fixme` or fixed sleep; the 3 s ack timeout is a real contract poll.
- The real-peer tool is test infrastructure under `tests/tools/`, not shipped in the single HTML file.

The app blob was re-verified as `8fe4e8e...` after all browser runs, mutants and the real-peer probe;
the control remained `4991bdc5...`; the working tree stayed clean.

---

## 2. Contract and adversarial review

### 2.1 Outbound v2 shape and validation

`buildBusTransfer` validates a non-empty string target and string content; content over 100,000
characters is rejected before any queue write or broadcast. The message is
`{schemaVersion:2, id, senderApp:'notebook', targetApp, title, language, content, contentLength,
timestamp, expiresAt = timestamp + 600000, ackRequested:true}`. `normalizeBusLanguage` maps
`md|markdown`, `py|python3|python`, `js|node|nodejs|javascript`, `yml|yaml`, `html|css|json|sql` and
maps text/missing/unknown to `markdown`. S5-17 checks the exact shape, unique id, timestamps, language,
size failure, text fallback and the 10-item cap.

### 2.2 Delivery, claim and status

`readTransferQueue` filters expired v2 entries on read and writes the pruned list back; v1 entries
have no `expiresAt` and are untouched. `deliverBusMessage` uses a per-tab in-flight map, checks the
durable `processed` set, rejects a foreign claim, writes its own claim, waits 60 ms, and calls
`confirmBusDelivery`. Confirm re-reads the claim, inserts one cell, marks processed, removes the queue
entry and calls `ackBusMessage`; the processed branch removes the queue entry and **does not ack**
(the winner already did). The early processed path re-acks only when a durable queue entry still
exists. Recovery mode returns before claiming; a missing active notebook deletes the claim and leaves
the item queued. `sendToStudio` shows `Sending …`, then `Delivered to <TARGET>` only after a live or
durable ack, or `Queued for <TARGET> (not yet acknowledged)` after 3 s. No queue write is treated as
delivery. These behaviors match handoff §3.4/§8 and Addendum E.

### 2.3 Expiry, v1 compatibility and recovery

`processed`/`acks` expire after 7 days; claims are pruned after 5 s. Expired inbound messages are
removed; oversized inbound messages are removed and logged. A v1 message without `schemaVersion` is
normalized (`legacy` sender, derived TTL) and deduped by id; a v2 message keeps the six legacy fields,
so the pinned v1 receiver shape inserts once and ignores the extra fields. The v2 ack has no
`targetApp` and is ignored by the v1 `targetApp` guard. Recovery mode leaves an item queued, unacked
and unprocessed, and S5-20 retries after recovery is resolved.

---

## 3. Protocol-pin review

### 3.1 Pinned peers

| Peer | Pinned commit | File blob | SHA-256 (LF bytes) | Bytes |
| --- | --- | --- | --- | ---: |
| Markdown Studio | `92b635c2aa6499687e573b5f67ba7809d3d10007` | `567402aac4d087dd1695309fd2a561c8d033de9d` | `759C2A95F27D576BD2D0979A8AA05AE471FB21BCC57113E0D70F529261C13139` | 237,594 |
| Notepad Studio | `690cfc8e8e032fe78044da5fcdbe961baffde3c4` | `5c30b6328d46e3fad07f3e67b6a10c8c61c29d66` | `CD5B49DF8957C7FBFFBC0E05BEBF65BFEEF7E62846C56D9AE738FBD7688AA156` | 147,840 |

I extracted both files from the pinned commits with `git cat-file`, verified the blobs and SHA-256
values, and read the `sendToStudio` / `handleIncomingTransfer` / `checkPendingTransfers` excerpts. The
protocol document's channel, queue key, array/cap, six legacy fields, unconditional `Sent …` timing,
target filters and before-insert queue removal match the pinned files. The notebook v1 excerpt is
correctly labeled “condensed”; the peer excerpts are verbatim. Addendum B and handoff Addendum E
correctly document the transitory `claims` bucket alongside `processed`/`acks`.

### 3.2 Real-peer probe

The pinned Notepad file was served with the notebook candidate on one loopback origin:

```text
node tests/tools/bus-peer-probe.mjs scripts/notebook-studio.html C:\Users\jmc53\AppData\Local\Temp\opencode\p4d-protocol\notepad-studio-pinned.html notepad
```

Both files were hash-verified (`5c30b632...` remained unchanged). The probe exited 0 with exactly the
protocol Addendum A result: `tabsBefore: 3`, `tabsAfter: 4`, active
`⚡javascript_cell.txt✕`, content `console.log("BUS-PROBE");`, sender
`Queued for NOTEPAD (not yet acknowledged)`, focus replay stayed at 4 tabs, queue `[]`, `passed: true`.
No peer behavior beyond the read/observed files is claimed.

---

## 4. Test integrity

`tests/phase4-d-studio-bus.spec.js` is new. It uses both browsers and both origins, fresh contexts,
synthetic storage, `trackErrors(...).expectNone()`, and no `.skip`/`.only`/fixed sleeps. The
BroadcastChannel probe is injected by the test and labeled as a test-side peer, not an app hook.
S5-17 covers the exact outbound v2 shape, language normalization, `text → markdown`, the 100,001-char
failure, and the 10-item cap. S5-18 covers `Sending …`, a live ack, and the unacknowledged
`Queued …` timeout, with the queue retained. S5-19 covers two tabs, one injected message, one insert,
one processed record, one ack and focus replay. S5-20 covers recovery and retry. S5-21 covers restart
dedupe, expired entries, read-time pruning, inbound oversize, processed TTL and a fresh processed
record. S5-22 covers v1 acceptance, the real ack key set (no `targetApp`), the v1 receiver guard and
the unchanged channel/key.

The test/QA records were checked against the app: S5-19’s normal path is non-vacuous, the 80-run stress
passes, and the mutants below fail the intended rows. Two gaps found by this audit (cross-tab replay
ack and malformed queue entries) are not covered by the committed rows; they are reported below as
AUD-P4D-01/02.

---

## 5. Negative control

The byte-exact P4-C app (blob `4991bdc5...`, 221,559 LF bytes) was run through `NB_APP_PATH`; its blob
was re-verified after the control run.

| Row | Chromium file | Chromium http | Firefox file | Firefox http | Classification |
| --- | --- | --- | --- | --- | --- |
| S5-17 | FAIL | FAIL | FAIL | FAIL | No v2 outbound shape / size gate |
| S5-18 | FAIL | FAIL | FAIL | FAIL | No ack-gated status |
| S5-19 | FAIL | FAIL | FAIL | FAIL | No claim/processed dedupe |
| S5-20 | FAIL | FAIL | FAIL | FAIL | No recovery/queue retry contract |
| S5-21 | FAIL | FAIL | FAIL | FAIL | No restart/expiry/processed TTL |
| S5-22 | FAIL | FAIL | FAIL | FAIL | No v2/v1 compatibility |

Observed: **24 failed / 0 passed** — 12 failed per browser, 12 failed per origin, every row 4/4.
The failures are assertion/behavior failures, not timeouts; no control pass was counted for an
environment error.

---

## 6. Evidence

All browser suites ran sequentially at `--workers=4`; no suite overlapped another.

| Check | Command | Independently observed result |
| --- | --- | --- |
| P4-D matrix | `npx playwright test tests/phase4-d-studio-bus.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **24/24 passed** — 12 Chromium, 12 Firefox; 12 `file`, 12 `http`; each row 4/4 |
| Negative control | Same spec with `NB_APP_PATH=%TEMP%\opencode\notebook-studio-pre-p4d.html` | **24/24 failed** — 12/12 per browser and per origin |
| P1 import + persistence | `npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **232/232** — 116 Chromium, 116 Firefox; 116 `file`, 116 `http` |
| P2-A security + strengthening | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **82/82** — 41 Chromium, 41 Firefox; 40 `file`, 40 `http`, 2 static |
| P2-B JS isolation | `npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **66/66** — 33 Chromium, 33 Firefox |
| P3-F static guards | `npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **6/6** — 3 Chromium, 3 Firefox |
| P4-A regression | `npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **36/36** — 18 Chromium, 18 Firefox; 18 `file`, 18 `http` |
| P4-B regression | `npx playwright test tests/phase4-b-jupyter.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **28/28** — 14 Chromium, 14 Firefox; 14 `file`, 14 `http` |
| P4-C regression | `npx playwright test tests/phase4-c-markdown.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **16/16** — 8 Chromium, 8 Firefox; 8 `file`, 8 http |
| Full committed matrix | `npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list` | **624/624** on the clean rerun — 312 Chromium, 312 Firefox; 306 `file`, 306 `http`, 12 static; 6.9 min. The first attempt was 620/624 with four Firefox 60 s CodeMirror boot timeouts (P4-A/P4-B only), not counted as a pass |
| Stability | `npx playwright test tests/phase4-d-studio-bus.spec.js --project=chromium --project=firefox --repeat-each=5 --workers=4 --reporter=list` | **120/120** — 60 Chromium, 60 Firefox; 60 `file`, 60 `http` |
| S5-19 stress | `npx playwright test tests/phase4-d-studio-bus.spec.js --project=chromium --grep "S5-19" --repeat-each=40 --workers=4 --reporter=list` | **80/80** — Chromium `file` + `http` |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2/2** |
| Test list | `npx playwright test --list` | **624 tests in 16 files** |
| Inline syntax / spec/probe parse / diff check | `node tests/check-inline-syntax.mjs`; `node --check` on the spec and probe; `git diff --check 9fd51c4..HEAD` | **OK (195,044 chars) / OK / clean** |

---

## 7. Independent mutants

Each app mutant was a `%TEMP%` copy run through `NB_APP_PATH` against the P4-D spec at `--workers=4`;
the repository app was re-verified as `8fe4e8e...` afterwards.

| Mutant | Change | Failed rows | Result |
| --- | --- | --- | --- |
| (a) | Ack carries `targetApp` | S5-22 4/4 | Caught — 4 failed / 20 passed |
| (b) | Remove read-time expiry pruning | S5-21 4/4 | Caught — 4 failed / 20 passed |
| (c) | Restore processed-branch re-ack | S5-19 in stress: 7/80 | Caught by the 40× stress — 73/80; the single 24-test run happened to pass |
| (d) | Insert without owning the claim | S5-19 3/24 | Caught — 3 failed / 21 passed |
| (e) | Immediate `Delivered` | S5-18 4/4 | Caught — 4 failed / 20 passed |
| (f) | Remove both recovery guards | S5-20 4/4 | Caught — 4 failed / 20 passed |
| (g) | Drop outbound `schemaVersion` | S5-17 4/4 and S5-22 4/4 | Caught — 8 failed / 16 passed |

No mutant survived when the correct row/stress was applied. Mutant (c) is timing-sensitive: a single
24-test run passed, but the required S5-19 stress exposed 7 duplicate-ack failures in 80 runs. This is
the same class as QA-P4D-01, but the audit probe in §8 found a separate replay edge still present in
the final build.

---

## 8. Findings

### AUD-P4D-01 — Two tabs replaying a processed id with a lingering queue entry can both ack (Low)

S5-19’s normal delivery and 80-run stress pass, and no duplicate insert was observed. However, if a
processed id is replayed while a durable queue entry for it still exists (the crash/restart window
between the processed write and queue removal), two tabs can both take the early processed path: each
reads the queue, sees the entry before the other removes it, and calls `ackBusMessage`. An independent
same-origin probe with two app tabs and a third BroadcastChannel probe seeded
`processed[id]` plus the queue entry, then dispatched focus in both tabs; **100/100 iterations produced
two acks** (max ack count 2), with no insert (the id was already processed), queue removal and
idempotent sender settlement. This violates the “winner-only ack”/S5-19 one-ack contract for this
replay edge, but not at-most-once **delivery**: the message is not inserted twice, no false
`Delivered` status is produced, and the sender’s `settleBusAck` is idempotent.

Recommendation: give the replay path a cross-tab single-ack winner (for example re-use the claim/
settle step or remove the queue entry with an atomic claim check before acking) and add a two-tab
processed+queue replay row. Non-blocking Low; the core at-most-once insert and truthful-status
requirements still hold.

### AUD-P4D-02 — Malformed queued entries are logged but never removed (Informational)

An independent queue probe seeded a message with no `id` and a message with non-string `content`.
The app loaded without inserting anything and logged `Ignored transfer: missing id` and
`Ignored transfer: content is not text`; the queue still contained both entries, and a focus dispatch
logged the same errors again. No ack or processed record was written. This is safe (no insert/ack),
but a malformed or hostile v1/v2 queue entry can produce repeated focus-time logging and occupy the
queue until the 10-item cap evicts it. Recommendation: remove or quarantine invalid entries after
logging (or rate-limit the repeated log). Informational; no at-most-once or status defect.

No other application defect was found. The exact status strings (`Sending …`, `Delivered to <TARGET>`,
`Queued for <TARGET> (not yet acknowledged)`), the 100k limit, ack/no-`targetApp` shape, queue cap,
recovery mode, expiry and v1 compatibility behave as specified. An ack for an unknown id is ignored;
no false delivery or ack-without-insert path was observed.

---

## 9. QA/QC closure review (QA-P4D-01..06)

| Item | Status | Independent evidence |
| --- | --- | --- |
| QA-P4D-01 (duplicate ack) | **CLOSED as originally scoped** | The confirm processed branch no longer acks; the new replay edge is AUD-P4D-01 (Low), not a reopening of the original confirm-branch defect. |
| QA-P4D-02 (real ack shape) | **CLOSED** | Mutant (a) with `targetApp` on the ack fails S5-22 4/4; the real ack has no `targetApp`. |
| QA-P4D-03 (read-time pruning) | **CLOSED** | Mutant (b) removing read-time pruning fails S5-21 4/4; the foreign-expired entry assertion is load-bearing. |
| QA-P4D-04 (documentation) | **CLOSED** | Protocol §2.1 is labeled condensed; Addenda B/E document `claims`; the peer excerpts and hashes match. |
| QA-P4D-05 (font/network noise) | **NOTED — environmental only** | No app defect; clean reruns produced 24/24, 120/120 and 624/624. |
| QA-P4D-06 (coverage) | **CLOSED** | S5-17 text→markdown and cap; S5-21 inbound oversize; the mutants above fail the intended rows. |

The amended QA verdict is supported for the original findings. AUD-P4D-01/02 are new audit observations:
AUD-P4D-01 is a Low replay-edge ack redundancy; AUD-P4D-02 is informational queue hygiene. Neither
changes the at-most-once insert result or the truthful-status result.

---

## 10. Gate G4 status

**Gate G4: NOT DECLARED.**

P4-D contributes evidence for the G4 clauses:

- cross-studio messages delivered at most once per receiver across focus/broadcast/restart —
  S5-19/S5-21, the 80-run S5-19 stress and the claim/processed design (with the documented
  best-effort single-origin limitation);
- truthful fail/retry states — S5-18/S5-20 and the real v1 peer probe (`Queued…`, not `Delivered`);
- the versioned message contract and additive compatibility — S5-17/S5-22 and the pinned peer
  comparison.

The remaining G4 clauses are not implemented or evidenced by P4-D:

- **P4-E** — failure/retry UX and HTML reopen safety;
- **P4-F** — live-app static identity guard, final documentation and final evidence package.

G4 is declared only by the independent auditor after all P4-A..P4-F batches and the full Gate G4
evidence exist. This report is a P4-D decision, not a Gate G4 declaration.

---

## 11. Repository state and deliverable

- HEAD `dc38689...`; app blob `8fe4e8e...`; SHA-256 `3D2AF717...`; 238,242 bytes / 5,945 CRLF /
  5,946 lines, re-verified after all runs, mutants and the peer probe.
- Pre-P4-D control blob `4991bdc5...` re-verified before and after the control run.
- Working tree clean before this report; the only change made by this review is this report,
  committed alone with the message
  `Audit (independent): Phase 4 P4-D decision and G4 evidence status`.
- No app, test, tool, handoff, record, protocol, cycle-log, QA report, prior report or fixture was
  modified; nothing was pushed, merged, reset, cleaned, stashed or switched.

**P4-D: PASS (approved with non-blocking findings AUD-P4D-01/02). Gate G4: NOT DECLARED.**

---

## Addendum (2026-12-04) — AUD-P4D-01/02 closure on `281f2aa`

**Amended P4-D decision: PASS. Gate G4: NOT DECLARED.** The coder remediated both findings. I reviewed
commit `281f2aae6118097f0f85751947f7858a3b80e942` ("Phase 4 P4-D auditor remediation: winner-only
replay ack, malformed-entry prune (AUD-P4D-01/02)") and QA closure `b6e83e787ab0f24dbfd65cbc7299c579817040bf`,
on top of `583249a` (this decision) and `dc38689`. `git show --stat 281f2aa` changes the app, P4-D spec,
record and cycle log. `git diff 583249a..HEAD -- scripts/notebook-studio.html` is confined to the two
remediated behaviors. The final app is blob `69a5cfc4e5e90b14a899f91672e008809096cb66`, SHA-256
`C34CC2F85683D577AE3C91BB7BA6E8E0C51B70BA5B4B4B9875375E8619565F31`, 238,857 bytes / 5,958 CRLF /
5,959 lines. The working tree was clean at the start and end.

### A1. Remediation diff review

- **AUD-P4D-01:** the early processed path in `deliverBusMessage` now removes the stale queue entry and
  returns without calling `ackBusMessage`. The winner's delivery ack is the only ack. A replay with a
  processed id, even with its queue entry restored and both tabs focused, inserts nothing and adds no
  ack. If the winner crashed before acking, the sender truthfully remains queued.
- **AUD-P4D-02:** `checkPendingTransfers` now rewrites the queue after dropping malformed
  notebook-target entries once (missing/empty `id` or non-string `content`), logs one error, leaves
  foreign-target entries untouched, and still delivers a following valid entry. S5-21 covers a missing
  id and non-string content.

The new S5-19 and S5-21 assertions are test-only; no other app behavior changed. The record §4.10
accurately documents both closures. The historical §4.9 sentence (“a durable replay is re-acked only
by the early processed path when a queue entry still exists”) describes the pre-remediation state and
is superseded by §4.10; it should be read as history, not current behavior.

### A2. Independently reproduced closure evidence

| Check | Result |
| --- | --- |
| Two-tab processed replay probe | **100/100 iterations with zero new acks**; one cell remained, queue removed, no duplicate insert. Previous build gave two acks in 100/100. |
| S5-19 + S5-21 targeted | **8/8 passed** (S5-19 4/4, S5-21 4/4; 4 Chromium, 4 Firefox; 4 `file`, 4 `http`) |
| P4-D matrix | **24/24** (12 Chromium, 12 Firefox; 12 `file`, 12 `http`); each row 4/4 |
| Negative control (`4991bdc5...`, byte-exact P4-C app) | **24/24 failed** — 12/12 per browser and per origin |
| Stability | **120/120** at `--workers=4` |
| S5-19 stress | **80/80** (Chromium, both origins, repeat 40) |
| Full matrix | **624/624** at `--workers=4` (312 Chromium, 312 Firefox; 306 `file`, 306 `http`, 12 static; 7.1 min) |
| Rollback | **2/2** |
| Test list / inline / spec/probe parse / diff check | **624 in 16 files** / **OK (195,659 chars)** / **OK** / **clean** |
| Live peer probe | **exit 0** — one Notepad tab, exact content, `Queued for NOTEPAD (not yet acknowledged)`, focus replay unchanged, queue `[]`; pinned peer blob still `5c30b632...` |
| App identity after all work | blob/SHA/bytes/CRLF/lines unchanged from the addendum header |

### A3. Mutant verification

| Mutant | Change | Result |
| --- | --- | --- |
| Restore early processed-path ack | `ackBusMessage(message)` in the processed branch | **S5-19 fails 4/4** — two ack broadcasts observed |
| Stop pruning malformed entries | Keep malformed notebook-target entries in the queue | **S5-21 fails 4/4** — malformed entries remain instead of `[]` |

The repository app blob was re-verified as `69a5cfc4...` after both mutants. No app, test or tool file
was edited by this review.

### A4. Finding status and wording

- **AUD-P4D-01 (Low, replay-edge duplicate ack): CLOSED.** The early processed path never acks; the
  two-tab replay probe produced no new ack in 100/100 iterations, S5-19 passes 4/4 and the 80-run
  stress is green. The no-double-insert and truthful-status properties remain intact.
- **AUD-P4D-02 (Informational, malformed queue entries): CLOSED.** Malformed notebook-target entries
  are dropped once, logged once, the queue is rewritten, and a following valid entry still delivers;
  S5-21 passes 4/4 and the mutant that keeps malformed entries fails 4/4.
- **QA-P4D-01..04/06:** closed as scoped; **QA-P4D-05** remains the environmental font/network note.
- Record §4.10 is accurate and consistent with the code. The older §4.9 sentence is superseded by
  §4.10; it is historical text, not a current-behavior claim.

### A5. Amended decision

**P4-D: PASS (amended; AUD-P4D-01 and AUD-P4D-02 CLOSED). Gate G4: NOT DECLARED.** P4-E and P4-F
remain; this addendum amends the P4-D decision only and is not a Gate G4 declaration.

**Commit:** the only repository change in this amendment is this decision document, committed alone as
`Audit (independent, amendment): Phase 4 P4-D AUD-P4D-01/02 closed`. No push, merge, reset, clean,
stash or switch.
