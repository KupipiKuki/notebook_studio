# Notebook Studio — Phase 4 P4-E independent auditor decision (failure UX and export reopen safety)

Auditor: independent (spawned reviewer; not the P4-E coder, QA/QC reviewer or prior-phase auditor). Date:
2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`ed8a46139813cf28d949fe75b4ffc1446b02bb81` ("QA/QC (independent): Phase 4 P4-E QA-P4E-01..03
closure"), on top of `2b94eea` (QA remediation), `9dfd0fe` (QA report), `dce5864` (P4-E), and the P4-D
amendment `0bfb367`. origin/wp/phase1 is `b2883f5` (Phase 3 pushed). Gate G4 is not declared. The
working tree was clean at the start and end of the audit; the only repository change made by this
review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §7 and Gate G4;
`docs/remediation/Notebook_Studio_Phase4_Handoff.md` §3.5 and §9;
`docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` §5 (including §5.8);
`docs/audit/Notebook_Studio_Phase4E_QAQC.md` (including the amended PASS); the P4-E cycle-log entries;
and prior auditor decisions.

**P4-E decision: PASS (approved with non-blocking findings AUD-P4E-01/02).** The download contract now
returns and reports a useful outcome, success is never claimed from a failed download, clipboard
success is gated on resolution, pickers cancel silently and fall back honestly, failed native saves
keep the unsaved flag, and the exported HTML reopens script-free with hostile source as text. No
application defect was found in the P4-E scope. The two findings are informational edge/coverage
observations: a native disk-save success whose browser persist also fails still shows the disk-save
success toast, and the forced-failure rows do not directly pin every anchor/clipboard throw branch.

**Gate G4: NOT DECLARED.** P4-E contributes the failure-UX and HTML-reopen evidence. P4-F (static
guards, final documentation and final package) remains, and the declaration belongs to the
independent auditor after the full G4 evidence exists.

---

## 1. Reviewed submission and identity

| Item | Independently verified value |
| --- | --- |
| HEAD | `ed8a46139813cf28d949fe75b4ffc1446b02bb81` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` |
| App SHA-256 (CRLF working tree) | `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` |
| Bytes | **241,891** |
| CRLF pairs | **6,047** |
| Lines | **6,048** |
| P4-D baseline | commit `0bfb367`, app blob `69a5cfc4e5e90b14a899f91672e008809096cb66` |
| Pre-P4-E control | `%TEMP%\opencode\notebook-studio-pre-p4e.html`; `git hash-object` verifies blob `69a5cfc4...`; 238,857 bytes at the CRLF working-tree form |
| `git diff 0bfb367..HEAD -- scripts/notebook-studio.html` | 141 insertions / 52 deletions, confined to the failure-UX areas |

The application diff contains only the failure-UX work: `downloadFile`/`reportDownloadOutcome`, the
four export handlers, both recovery-download handlers, `downloadNotebookBackup`,
`deliverSaveSnapshot` and the native-save fallbacks, `copyTextToClipboard` and both copy call sites,
the open-picker error log, the HTML language-label escaping, and the `#fileInput` clearing path.
Explicit no-change checks (diff plus source inspection):

- No storage key, workspace `schemaVersion`, export document content/format, import parser, renderer,
  P3 lifecycle or Studio Bus behavior change.
- The last app line is the escaped language label (`escapeHtml(cell.language.toUpperCase())`); no
  other export-content change.
- No app test hook (`window.__*`, `data-test`, `NB_APP_PATH` branch or equivalent). The P4-E spec has
  no `.only`, `.skip`, `fixme` or fixed sleep; all doubles are labeled test-side API boundaries.
- The `#fileInput` handler clears its value immediately after reading, so a parse error leaves the
  input reusable; the native-open path logs a non-cancel picker error and falls back to that input.

The app blob was re-verified as `f14f598a...` after all browser runs and mutants; the control stayed
`69a5cfc4...`; the working tree stayed clean.

---

## 2. Contract and adversarial semantics review

### 2.1 Download contract

`downloadFile(content, filename, mimeType)` validates string inputs and returns
`{ ok: true }` only after the anchor click attempt, or `{ ok: false, error }` on a thrown
Blob/URL/anchor operation. The object URL is revoked in `finally` after the click (never before);
browser-level download blocking remains an explicitly documented, undetectable limit. `downloadFile`
never shows a toast. `reportDownloadOutcome` is the single export wrapper: success toast only on
`ok`, otherwise `Export failed: <reason>` plus one error-log entry. The recovery-download handlers,
`downloadNotebookBackup`, and `deliverSaveSnapshot` all inspect the outcome before claiming success.

### 2.2 Clipboard contract

`copyTextToClipboard` checks `navigator.clipboard.writeText`; an absent API reports
`Clipboard is unavailable in this browser` and logs once. It catches a synchronous throw, wraps the
returned promise, shows success only in the resolve handler, and catches a rejection with
`Copy failed: <reason>` plus a log entry. Both the per-cell Copy and error-log Copy use this helper;
success is not shown before resolution. The browser test double covers denied, absent, deferred-
success and post-resolve behavior.

### 2.3 Picker and save contract

Open and save-picker `AbortError`/cancel paths return silently with no download, toast or state
change. A non-cancel open error logs and falls back to the hidden file input. A non-cancel save error
falls back to a download through `deliverSaveSnapshot`; a failed fallback download shows
`Save failed: <reason>`, logs, and leaves the unsaved-to-file flag in memory and storage. A native
disk write success clears the flag only when the captured snapshot is still current and reports the
disk save truthfully.

### 2.4 HTML export/reopen

The HTML header, source, Markdown-derived output, table text, formatted/raw text and language label
are escaped; HTML/CSS previews become explicit notes; Markdown output is fail-closed through the
existing sanitizer; plots are emitted only for a strict `data:image/png;base64` source; unknown blocks
are omitted. The exported document is static and script-free.

---

## 3. Test integrity

`tests/phase4-e-failure-ux.spec.js` adds 10 tests (40 browser/origin combinations) with no
`.skip`/`.only`/fixed sleeps and no app hooks. S5-23 forces `URL.createObjectURL` to throw and checks
all four exports for `Export failed` with one log each and zero anchor clicks. S5-23b checks
create → click → revoke order and the success toast. S5-23c writes the real download to a temp file,
opens it via `file://`, and checks the title, zero scripts/iframes, no marker, hostile source as text
and the HTML-preview note. S5-24a/b/c cover denied, absent and deferred clipboard states, including
the pre-resolve no-success assertion and the error-log copy. S5-25/S5-25b cover picker cancel and
non-cancel fallback/file-read errors. S5-26 covers native write failure plus fallback success and the
double failure with the unsaved flag in memory and storage. S5-27 covers six incompatible-format
rejections atomically.

The rows are non-vacuous on the pre-P4-E control; the five lock rows are documented pre-green locks.
The tests use only labeled API-boundary doubles; the app exposes no test hook.

---

## 4. Negative control

The byte-exact P4-D app (blob `69a5cfc4...`, 238,857 bytes in the working-tree form) was run through
`NB_APP_PATH`; its git blob was re-verified after the control run.

| Row | Chromium file | Chromium http | Firefox file | Firefox http | Classification |
| --- | --- | --- | --- | --- | --- |
| S5-23 | FAIL | FAIL | FAIL | FAIL | No outcome check / success on forced failure |
| S5-23b | PASS | PASS | PASS | PASS | Lock — old create/click/revoke order already correct |
| S5-23c | PASS | PASS | PASS | PASS | Lock — old HTML was already escaped/script-free |
| S5-24a | FAIL | FAIL | FAIL | FAIL | No clipboard rejection handling |
| S5-24b | FAIL | FAIL | FAIL | FAIL | No clipboard API check |
| S5-24c | PASS | PASS | PASS | PASS | Lock — old `.then` also deferred success; strengthened test remains pre-green here |
| S5-25 | PASS | PASS | PASS | PASS | Lock — picker cancel was already silent |
| S5-25b | FAIL | FAIL | FAIL | FAIL | No picker error log / fallback outcome |
| S5-26 | FAIL | FAIL | FAIL | FAIL | Failed save could clear/toast incorrectly |
| S5-27 | PASS | PASS | PASS | PASS | Lock — explicit incompatible-format errors already existed |

Observed: **20 failed / 20 passed** — 10 failed + 10 passed per browser and per origin. The five
discriminators fail 4/4 each; the five locks pass 4/4 each. No timeout or environment error was
counted as a pass.

---

## 5. Evidence

All browser suites ran sequentially at `--workers=4`; no suite overlapped another.

| Check | Command | Independently observed result |
| --- | --- | --- |
| P4-E matrix | `npx playwright test tests/phase4-e-failure-ux.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **40/40 passed** — 20 Chromium, 20 Firefox; 20 `file`, 20 `http`; each of 10 tests 4/4 |
| Negative control | Same spec with `NB_APP_PATH=%TEMP%\opencode\notebook-studio-pre-p4e.html` | **20 failed / 20 passed** — 10/10 per browser and per origin |
| P1 import + persistence | `npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **232/232** — 116 Chromium, 116 Firefox; 116 `file`, 116 `http` |
| P2-A security + strengthening | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **82/82** — 41 Chromium, 41 Firefox; 40 `file`, 40 `http`, 2 static |
| P2-B JS isolation | `npx playwright test tests/phase2b-js-isolation.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **66/66** — 33 Chromium, 33 Firefox |
| P3-F static guards | `npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **6/6** — 3 Chromium, 3 Firefox |
| P4-A regression | `npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **36/36** — 18 Chromium, 18 Firefox; 18 `file`, 18 `http` |
| P4-B regression | `npx playwright test tests/phase4-b-jupyter.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **28/28** — 14 Chromium, 14 Firefox; 14 `file`, 14 `http` |
| P4-C regression | `npx playwright test tests/phase4-c-markdown.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **16/16** — 8 Chromium, 8 Firefox; 8 `file`, 8 `http` |
| P4-D regression | `npx playwright test tests/phase4-d-studio-bus.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **24/24** — 12 Chromium, 12 Firefox; 12 `file`, 12 `http` |
| Full committed matrix | `npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list` | **664/664** — 332 Chromium, 332 Firefox; 326 `file`, 326 `http`, 12 static; 6.6 min |
| Stability | `npx playwright test tests/phase4-e-failure-ux.spec.js --project=chromium --project=firefox --repeat-each=5 --workers=4 --reporter=list` | **200/200** — 100 Chromium, 100 Firefox; 100 `file`, 100 `http` (one earlier attempt had four Firefox boot timeouts, no assertion failure) |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2/2** |
| Test list | `npx playwright test --list` | **664 tests in 17 files** |
| Inline syntax / spec parse / diff check | `node tests/check-inline-syntax.mjs`; `node --check tests/phase4-e-failure-ux.spec.js`; `git diff --check 0bfb367..HEAD` | **OK (198,697 chars) / OK / clean** |

---

## 6. Independent mutants

Each mutant was a `%TEMP%` copy of the candidate app run through `NB_APP_PATH` against the full P4-E
spec at `--workers=4`; the repository app was re-verified as `f14f598a...` afterwards.

| Mutant | Change | Caught by | Result |
| --- | --- | --- | --- |
| (a) | Always take the success branch in `reportDownloadOutcome` | S5-23 4/4 | Caught — 4 failed / 36 passed |
| (b) | Revoke the object URL before click | S5-23b 4/4 plus collateral S5-23c/S5-25b/S5-26 | Caught — 14 failed / 26 passed |
| (c) | Remove the clipboard rejection `.catch` | S5-24a 4/4 | Caught — 4 failed / 36 passed |
| (d) | Remove the clipboard API check | S5-24b 4/4 | Caught — 4 failed / 36 passed |
| (e) | Show clipboard success before the deferred write resolves | S5-24c 4/4 | Caught — 4 failed / 36 passed |
| (f) | Treat save-picker cancel as a fallback download | S5-25 4/4 | Caught — 4 failed / 36 passed |
| (g) | Clear the unsaved flag on a failed save | S5-26 4/4 | Caught — 4 failed / 36 passed |
| (h) | Skip the open-picker error log | S5-25b 4/4 | Caught — 4 failed / 36 passed |
| (i) | Stop logging rejected import formats | S5-24c 4/4, S5-25b 4/4 and S5-27 4/4 | Caught — 12 failed / 28 passed |
| (j) | Embed hostile source raw in the HTML export | S5-23c 4/4 | Caught — 4 failed / 36 passed |

No survivor was found. Mutants (b) and (i) produced collateral failures because an early revoke
cancels some real downloads and removing the parse log also removes a copy/log fixture dependency;
the intended rows are pinned.

---

## 7. Additional independent probes

- **Hostile HTML reopen:** an exported hostile fixture with `</pre><script>…</script>` and an
  `onerror` image, plus a hostile notebook name containing `</title><script>…</script>`, reopened from
  a temp `file://` path with **0 scripts, 0 iframes, `window.__pwned` undefined**, hostile tags
  visible as text and no page errors.
- **Recovery-download failure:** forcing `URL.createObjectURL` to throw produced
  `Recovery backup failed: forced-recovery` with the recovery log entry and no success toast; the
  recovery payload was not mutated.
- **File input after a parse error:** the input value was empty after the error and a subsequent valid
  import with a new file succeeded, leaving the prior workspace intact until the valid import.
- **Export while a run is pending:** source inspection shows the HTML export uses the committed
  `outputModel` (run start clears it), consistent with the P4-A/P4-B snapshot rules; no stale/partial
  output path was found.
- **Save success plus browser-persist failure:** with a native disk save double succeeding and
  `localStorage.setItem('np_notebook_state', …)` forced to throw, the final toast was
  `Saved directly to disk: chosen.nb`; the error log recorded `Browser save failed: quota-denied`.
  The disk save is truthful, but the browser-persist failure is not surfaced in the final toast.

---

## 8. Findings

### AUD-P4E-01 — A disk-save success with a browser-persist failure still ends with the disk-success toast (Informational)

When a native save succeeds but the subsequent `saveState()` browser persist fails (for example
quota/denial), `reportNativeSaveOutcome` still ends with `Saved directly to disk: <name>`; the
`Browser save failed: …` message is logged but overwritten in the toast. An independent probe with a
successful save double and a forced `localStorage.setItem` throw observed exactly that: disk save
success toast, two error-log counts, and no false claim that the browser workspace was persisted.
The disk file is saved, so this is not a false **file** success; the browser-persist failure is merely
less visible than the separate fallback-download failure path, which is correctly surfaced. No
P4-E contract row requires a combined toast. Informational; recommend a combined status/toast if the
browser persist is considered part of the same user action.

### AUD-P4E-02 — The forced-failure rows do not pin every anchor/clipboard throw branch (Informational, test coverage)

S5-23 forces `URL.createObjectURL` to throw, which exercises the main download failure contract, and
S5-24a exercises a clipboard promise rejection. The anchor-click/body-append throw branches and a
**synchronous** clipboard `writeText` throw are handled by the app (source inspection) but are not
directly exercised by a committed row. Likewise, the recovery-download failure, the file-input reset,
and a hostile notebook-name title were independently probed as correct but are not separate committed
rows. This is a coverage-depth note against handoff §3.5’s “URL/anchor operations” wording, not an
application defect. Informational.

No other application defect was found. The download outcome, clipboard states, picker cancel/fallback,
failed-save flag retention, incompatible-format errors and hostile HTML reopen all behave as
specified.

---

## 9. QA/QC closure review (QA-P4E-01/02/03)

| Item | Status | Independent evidence |
| --- | --- | --- |
| QA-P4E-01 (deferred clipboard success) | **CLOSED** | S5-24c uses a deferred write, asserts no success before resolution, then success; our early-success mutant fails 4/4. |
| QA-P4E-02 (in-memory unsaved flag) | **CLOSED** | S5-26 performs a second save and requires the persisted flag; our failed-save clear mutant fails 4/4. |
| QA-P4E-03 (language-label escaping) | **CLOSED** | HTML export uses `escapeHtml(cell.language.toUpperCase())`; the hostile reopen probe and source inspection confirm no unescaped label. |

The amended QA report is supported. AUD-P4E-01/02 are new informational observations; neither is an
application failure or a blocker for P4-E.

---

## 10. Gate G4 status

**Gate G4: NOT DECLARED.**

P4-E contributes evidence for the failure-UX/export-safety portion of §7:

- no false success on a forced download failure (S5-23);
- truthful clipboard denied/absent/deferred states (S5-24);
- silent picker cancel and honest non-cancel fallbacks (S5-25);
- failed-save flag retention and honest save failure (S5-26);
- atomic incompatible-format errors (S5-27);
- script-free exported HTML reopened in a real browser (S5-23c and the independent hostile probe).

**P4-F** (static guards, final documentation and final evidence package) remains. The final line of the
app is the QA-P4E-03 language-label escaping; no other failure-UX behavior is claimed.

G4 is declared only by the independent auditor after all P4-A..P4-F batches and the full Gate G4
evidence exist. This report is a P4-E decision, not a Gate G4 declaration.

---

## 11. Repository state and deliverable

- HEAD `ed8a461...`; app blob `f14f598a...`; SHA-256 `7733AD4A...`; 241,891 bytes / 6,047 CRLF /
  6,048 lines, re-verified after all runs and mutants.
- Pre-P4-E control blob `69a5cfc4...` re-verified before and after the control run.
- Working tree clean before this report; the only change made by this review is this report,
  committed alone with the message
  `Audit (independent): Phase 4 P4-E decision and G4 evidence status`.
- No app, test, tool, handoff, record, cycle-log, QA report, prior report or fixture was modified;
  nothing was pushed, merged, reset, cleaned, stashed or switched.

**P4-E: PASS (approved with non-blocking findings AUD-P4E-01/02). Gate G4: NOT DECLARED.**
