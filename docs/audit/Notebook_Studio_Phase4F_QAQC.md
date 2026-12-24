# Notebook Studio - Phase 4 P4-F independent QA/QC report

**Scope:** P4-F static guards, Phase 4 documentation and final package: `tests/phase4-f-static-guards.spec.js` (S5-28/S5-29/S5-30), `docs/security/Notebook_Studio_Trust_Model.md` section 6, `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` sections 5.9/6, the P4-F cycle-log entry, and the final-package evidence. No application change is included in this batch.

Reviewer: independent QA/QC (spawned reviewer; not the P4-F coder and not the Phase 4 auditor). Date: 2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD **`f9fec76`** ("Phase 4 P4-F: static guards, Phase 4 trust model and final package (S5-28..S5-30)") on top of `fea7359` (P4-E auditor decision), with `origin/wp/phase1` at `b2883f5`. The working tree was clean at the start and after every test and mutant run; the only repository change made by this review is this report.

**P4-F QA/QC verdict (amended 2026-12-04): PASS.** QA-P4F-01..05 are CLOSED on remediation HEAD `633a6e6` (addendum below); the historical PASS WITH FINDINGS review of `f9fec76` and its findings are retained. All required matrices, stability, rollback and package checks are green, and every required falsification mutant is caught. One new non-blocking informational observation, QA-P4F-06, is recorded in the addendum. The shipped app is unchanged and no app defect is claimed.

**Gate G4 is NOT declared by this report.** The record and cycle log correctly leave G4 to the independent auditor. Only that auditor may declare G4, on independently reproduced evidence.

---

## 1. Reviewed submission and scope

- **Commit under review:** `f9fec76`; parent `fea7359` (P4-E auditor decision).
- **Commit file set (4 files, +399 lines):**
  - `tests/phase4-f-static-guards.spec.js` (new, 211 lines)
  - `docs/security/Notebook_Studio_Trust_Model.md` (section 6 appended)
  - `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` (sections 5.9/6 appended)
  - `docs/remediation/Notebook_Studio_Cycle_Log.md` (one P4-F entry)
- **Application:** unchanged. The shipped file is the P4-E final app,
  `scripts/notebook-studio.html`, blob `f14f598afc68fb8b9085663f5de7979bb2c2b7bc`.
- **Scope reviewed:** the three static guards, their fixtures/pins, the Phase 4 trust-model
  boundaries and non-guarantees, the record's final identity/G4 map/evidence, and the P4-F
  documentation claims against the implementation.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md` section 7 and
  Gate G4; `docs/remediation/Notebook_Studio_Phase4_Handoff.md` sections 10 and 13; implementation
  record sections 5.9/6; `docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md`;
  `docs/security/Notebook_Studio_Trust_Model.md` section 6; the P4-F cycle-log entry; prior
  QA/audit reports. None was modified by this review.

---

## 2. Identity and no-unrelated-change verification

Independently derived from git and the working tree before and after all test, control and mutant
runs:

| Item | Value |
| --- | --- |
| HEAD | `f9fec76bfbe5f1156251b1226d4f0e5dcb8e7d6f` |
| Branch / origin | `wp/phase1` / `origin/wp/phase1` = `b2883f50238ad6b27ee1ad778d3b0a3ba45e9eac` |
| App git blob (`git hash-object`, also `HEAD:scripts/notebook-studio.html`) | `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` |
| App SHA-256 (CRLF working tree) | `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` |
| Bytes (CRLF working tree) | **241,891** |
| CRLF pairs / logical lines | **6,047 / 6,048** |
| Plan git blob (`HEAD:notebook_studio_remediation_plan.md`) | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` |
| Plan SHA-256 (CRLF working tree) | `8A2B466EA9A6815511F3C72E391741650D66F9E28BB004AFD46B4E50351DB822` |
| Plan bytes (CRLF working tree) | 36,116 |

**Diff confinement.** `git diff ed8a461..HEAD -- scripts/notebook-studio.html` is empty; the app blob
at `ed8a461`, `fea7359` and `HEAD` is the same `f14f598a...`. The P4-F commit touches only the four
files listed in section 1. The remediation plan blob is unchanged (`9941b6ba...`) and its
working-tree SHA-256 is the pinned `8A2B466E...`.

**No prior QA/audit report modified.** `git diff --stat fea7359..HEAD -- docs/audit` is empty. The
only `docs/audit` addition in the reviewed history is the P4-E auditor decision at `fea7359`, not a
modification of an earlier report.

**No app test hooks / skips.** The app has no `window.__nb*` hook, no `.skip(`/`.only(` literal, and
no fixed test sleep. Every `tests/phase4-*.spec.js` is free of `.skip(`, `.only(`, `test.fixme` and
`waitForTimeout(` (the guard scans itself through dynamically built literals).

---

## 3. Method and commands

All suites were run sequentially at `--workers=4` with `--reporter=line` on this Windows host; no
auditor or other browser suite was running concurrently. Mutants were applied to tracked files one
at a time, the full static-guard file was run, the file was restored with
`git checkout -- <path>`, and the app blob/SHA and clean tree were re-verified.

```text
npx playwright test tests/phase4-f-static-guards.spec.js --workers=4
npx playwright test --workers=4
npx playwright test tests/phase4-f-static-guards.spec.js --repeat-each=5 --workers=4
npx playwright test tests/phase1-rollback.spec.js --workers=4
npx playwright test --list
node tests/check-inline-syntax.mjs
node --check tests/phase4-f-static-guards.spec.js
git diff --check
```

The first full-matrix pass produced four Firefox 60 s CodeMirror boot timeouts (no assertion
failures): S5-03b `@http`, S5-06 `@file`, S5-06 `@http` and S5-07 `@file`, all at
`page.waitForSelector('.notebook-cell .CodeMirror')` in `tests/helpers.js:232`. The affected files
were rerun cleanly (**64/64**), then the complete matrix was rerun from scratch (**670/670**). This
is the documented CDN boot-budget flake class, not an assertion or app failure.

---

## 4. Results

| Check | Result |
| --- | --- |
| P4-F static guards (S5-28..30), Chromium + Firefox | **6/6 passed** |
| Full committed matrix, clean rerun | **670/670 passed** (9.0 min) at `--workers=4` |
| Full matrix, first pass | **666/670 passed**; 4 Firefox 60 s CodeMirror boot timeouts (no assertion failures) |
| Affected-file rerun (`phase4-a` + `phase4-b`) | **64/64 passed** (1.0 min) |
| Stability (P4-F, `--repeat-each=5`) | **30/30 passed** (4.8 s) |
| Rollback compatibility | **2/2 passed** (7.6 s) |
| `npx playwright test --list` | **670 tests in 18 files** |
| Inline script / spec parse / `git diff --check` | OK: inline **198,697** chars; spec parse OK; diff check clean |

Per-file `--list` counts: `phase1-import` 52, `phase1-persistence` 180, `phase1-rollback` 2,
`phase2-qa-strengthening` 28, `phase2-security` 54, `phase2b-js-isolation` 66,
`phase3-b-pyodide-queue` 24, `phase3-c-run-all` 28, `phase3-determinism` 28,
`phase3-d-retention` 32, `phase3-e-runtime-limits` 20, `phase3-f-static-guards` 6,
`phase4-a-format` 36, `phase4-b-jupyter` 28, `phase4-c-markdown` 16,
`phase4-d-studio-bus` 24, `phase4-e-failure-ux` 40, `phase4-f-static-guards` 6.

No committed-suite assertion failed. The only non-green results in this review were the intended
mutant runs and the first-pass boot timeouts above.

---

## 5. Guard falsification (tracked-file mutants, restored after each run)

Each row is one temporary mutation, the observed full static-guard result, and the guard that
detected it. "Survivor" means the full static-guard file still passed.

| # | Mutation | Observed | Caught by |
| --- | --- | --- | --- |
| a | Rename `BUS_STATE_KEY` in the app | 4 failed / 2 passed | **S5-28 2/2**, plus S5-29 2/2 collateral (app identity changed) |
| a2 | Rename `chooseMarkdownFence` in the app | 4 failed / 2 passed | **S5-28 2/2**, plus S5-29 2/2 collateral (app identity changed) |
| b | Add `test.only(` to `phase4-a-format.spec.js` | 2 failed / 4 passed | **S5-30 2/2** |
| c | Change every `241,891` identity occurrence in the record to `241,892` | 2 failed / 4 passed | **S5-29 2/2** |
| c2 | Change only the section 6.4 final identity row (`241,891` -> `241,892`) | **6/6 passed** | **SURVIVOR** (finding QA-P4F-02) |
| d | Append one CRLF to the remediation plan | 2 failed / 4 passed | **S5-29 2/2** (plan SHA-256 pin) |
| e | Create a temporary `docs/audit/Notebook_Studio_Phase4F_Auditor_Decision.md` containing `Gate G4: DECLARED`, record unchanged | 2 failed / 4 passed | **S5-29 2/2** |
| e2 | Change only record section 6.8 to `Gate G4: DECLARED`, no auditor decision | **6/6 passed** | **SURVIVOR** (finding QA-P4F-01) |
| f | Change the protocol phrase `v2 is additive` | 2 failed / 4 passed | **S5-29 2/2** |
| g | Corrupt a pinned peer SHA-256 in the protocol document | **6/6 passed** | **SURVIVOR** (finding QA-P4F-05) |

After every run the app was restored to blob `f14f598a...` / SHA-256 `7733AD4A...` /
241,891 bytes, the record/plan/protocol/audit tree was clean, and the temporary decision file was
removed. The final state re-ran the static guards 6/6.

**Required mutants are covered:** (a) marker removal is caught by S5-28; (b) `.only` is caught by
S5-30; (c) a full-record identity corruption is caught by S5-29; (d) a plan edit is caught by the
plan SHA pin; (e) an auditor-declared decision without a matching record is caught by S5-29. The
three survivors are narrower variants that expose guard depth, described below.

---

## 6. Documentation review against the implementation

**Document format v1 (trust 6.1).** Accurate. `buildNotebookDocument` emits
`format`/`formatVersion`/`id`/`name`/`cells` with no transient fields; `notebookDocumentError`
accepts legacy documents and rejects unknown/invalid format/version before mutation; import
normalization ignores unknown top-level fields, preserves a non-colliding notebook id, regenerates
colliding ids with a repair log, and keeps cell ids unique within a notebook. Exports do not write
storage, and the running-cell snapshot withholds the execution count. No overstatement found.

**Jupyter (trust 6.2).** Substantially accurate. The builder is nbformat 4.4, markdown cells have no
`outputs`/`execution_count`, code cells carry an outputs array, polyglot metadata is explicit, and
the importer is atomic with the documented text/PNG-only limits. One claim overstates the export
side: "plots as a strictly validated PNG (<= 2 MiB decoded)" is not enforced by the export builder;
see QA-P4F-03.

**Markdown (trust 6.3).** Accurate. The fence is `max(3, longest backtick run + 1)`, the info string
is normalized to `[a-z0-9_+.-]` with `text` as the empty default, Markdown cells are emitted
verbatim, and the `.md` import remains lossy and does not preserve notebook/cell identity or
metadata. The CRLF-normalization disclaimer is honest.

**Studio Bus v2 (trust 6.4).** Accurate in structure and limits: schema version 2, channel and
`gemini_studio_transfer_queue_v1` unchanged, 100,000-character limit, 10-minute message TTL, 7-day
processed/ack TTL, 3-second ack timeout, 60 ms claim settle, one lazily written
`gemini_studio_bus_state_v2` key, durable claim/processed replay rules, recovery-mode
non-consumption, and acknowledgement-gated status. One sentence is imprecise: "A v1 peer that never
acks stays queued" (see QA-P4F-04); the probe itself records an empty queue after the v1 peer
consumes the entry.

**Failure UX (trust 6.5).** Accurate. `downloadFile` returns `{ ok, error }` and reports success only
after the click attempt; `reportDownloadOutcome`, the recovery downloads, `deliverSaveSnapshot` and
the native-save fallbacks surface one honest error and preserve the unsaved flag; clipboard success
is resolve-gated with a caught rejection and an explicit unavailable state; picker cancel is silent
and non-cancel errors fall back; incompatible documents are rejected atomically. The "silently
blocked download is not detectable" limit is correctly stated.

**Non-guarantees (trust 6.6).** Accurate: silently blocked downloads, real OS picker/permission UX,
real Pyodide/matplotlib/sql.js, WebKit/cross-browser profiles, CDN-denied operation, same-origin
best-effort bus claims, lossy Markdown/Jupyter limits, and no output persistence are all stated as
limits rather than guarantees.

**Record 5.9/6 and cycle log.** Section 5.9 accurately records the two P4-E auditor findings as
informational. Section 6's change register, rows, final identity and evidence match the commit and
the independent counts, with the guard-depth overstatements noted in QA-P4F-05. Section 6.8 and the
cycle log truthfully state that **Gate G4 is not declared by the coder**; only the independent
auditor decides it.

---

## 7. Findings

### QA-P4F-01 - Low - S5-29's Gate G4 status check accepts a coder-side declaration

- **Evidence:** mutant (e2) changed only record section 6.8 from "Not declared by the coder" to
  `Gate G4: DECLARED`, with no auditor decision file. The full static guard passed **6/6**. The
  guard's "not declared" branch was satisfied by the separate section 6.1 sentence "Gate G4 is not
  declared by the coder." A matching false negative exists in the other direction: the decision
  document is recognised only by the exact regex `Gate G4:\s*DECLARED`, so an auditor declaration
  written as e.g. `Gate G4 - DECLARED` would be treated as undeclared while the record still says
  not declared.
- **Impact:** the guard's stated purpose is to keep G4 undeclared until the auditor; a partial
  coder-side declaration in section 6.8 can survive. The current record is truthful, and the
  auditor reads the documents independently, so this is a guard-depth issue, not a current status
  error.
- **Recommendation:** evaluate the section 6.8 block specifically (between `### 6.8` and the next
  heading), require exactly one of "Not declared" or "DECLARED" there, and fail if any G4
  declaration exists without the decision document. Accept more than one declaration spelling, or
  pin the exact declaration format in the handoff.

### QA-P4F-02 - Low - The identity check is record-wide, and the plan pin is a CRLF working-tree hash

- **Evidence:** mutant (c2) changed only the section 6.4 final identity row (`241,891` ->
  `241,892`); the full guard passed **6/6** because the earlier P4-E identity row still contains the
  correct value. Separately, the pinned plan SHA-256 `8A2B466E...` is the hash of the 36,116-byte
  CRLF working tree, not of the 35,867-byte LF blob `9941b6ba...` (LF SHA-256
  `0ADF89542ACF3B9CDE0EEBD7C94542668CFA3CE1C8CD748B4F84DEF442A17B74`). With `core.autocrlf=false`
  or on a canonical LF checkout, S5-29 fails even though the plan blob is unchanged. The record's
  plan row shows the blob, the CRLF SHA/bytes, and no line-ending qualifier.
- **Impact:** a corrupted final-package identity table can survive, and the plan pin is
  checkout-dependent rather than content-addressed. The current values are internally consistent
  on this Windows checkout.
- **Recommendation:** assert the identity in the section 6.4 row (or count occurrences), and pin the
  plan by blob content SHA-256 (or explicitly normalise line endings and label the CRLF working-tree
  hash). State the line-ending convention next to the plan row.

### QA-P4F-03 - Informational - Trust 6.2 overstates the Jupyter PNG export limit

- **Evidence:** trust 6.2 says exports emit "plots as a strictly validated PNG (<= 2 MiB decoded)."
  The export builder (`buildJupyterOutputs`) validates only
  `/^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/`; it does not decode the payload, check the PNG
  signature, or enforce 2 MiB. The 2 MiB decoded bound is enforced on import
  (`importJupyterOutputs`), and runtime plot capture has no size cap. An output model with a larger
  plot would be exported.
- **Impact:** documentation overstates the export guarantee. The emitted data URL is still an inert
  `data:image/png`, so this is not a script-injection or safety regression.
- **Recommendation:** amend the sentence to say the 2 MiB bound applies to imports and that exports
  validate the data-URL shape only, or add an export-side size check in a later app batch.

### QA-P4F-04 - Informational - "Stays queued" is imprecise for a non-acking v1 peer

- **Evidence:** trust 6.4 says "A v1 peer that never acks stays queued." The live probe in protocol
  Addendum A observed `queueAfterDelivery: "[]"` and sender status
  `Queued for NOTEPAD (not yet acknowledged)`: the v1 peer consumed the shared queue entry, so the
  entry does not stay queued; only the sender's unacknowledged status remains.
- **Impact:** wording only; the status string and the "never a delivery claim" rule are truthful.
- **Recommendation:** say the sender remains unacknowledged ("Queued ... (not yet acknowledged)"),
  not that the queue entry stays queued.

### QA-P4F-05 - Informational - Guard row descriptions are broader than some assertions

- **Evidence:** record 6.3 says S5-29 pins the protocol's "commits, blobs, SHA-256"; the guard checks
  the two commit hashes and two blob hashes but not the peer SHA-256 values. Mutant (g) corrupted
  the Markdown peer SHA-256 in the protocol document and the full guard passed **6/6**. Similarly,
  S5-28's "exactly one new key" checks six expected keys, the absence of the queue-v2 key and one
  `BroadcastChannel`, but does not enumerate all storage keys, so a new key other than
  `gemini_studio_transfer_queue_v2` would not be caught. The handoff section 10.1 also lists picker
  cancel/fallback markers for S5-28; the guard does not assert `AbortError` or the picker fallback
  strings (runtime S5-25/25b cover the behavior). S5-30's row-coverage check is textual presence,
  not proof that each row has a live test.
- **Impact:** the guards freeze the named markers but not every claim in the record's row summaries.
  The runtime rows still cover behavior.
- **Recommendation:** either narrow the record wording to the exact assertions or add the missing
  pins (peer SHA-256, exhaustive storage-key set, picker markers) and a stronger row-coverage check.

---

## 8. Residuals and limits

- The first full-matrix pass hit the documented Firefox CDN/CodeMirror boot budget under parallel
  load (4 timeouts, no assertion failures); the affected files and the clean full rerun were green.
  This is environment timing, not a weakened assertion.
- S5-29's G4 check is format-sensitive in both directions (finding QA-P4F-01) and its identity check
  is record-wide (QA-P4F-02).
- The plan identity is a CRLF working-tree pin; an LF checkout changes the hash (QA-P4F-02).
- The PNG export size/signature wording is broader than the code (QA-P4F-03).
- The "stays queued" wording is broader than the probe (QA-P4F-04).
- The guard proves marker presence/structure, not runtime behavior; runtime rows S5-01..S5-27 carry
  the behavior. The guard has no mutation hook, so falsification requires temporary edits to tracked
  files; all were restored and re-verified.
- The Windows Chromium/Firefox matrix remains the tested scope; WebKit, real OS pickers, real
  Pyodide/matplotlib/sql.js and silently blocked downloads remain outside it, as documented.
- No app change is claimed or reviewed here; all application behavior is inherited from the P4-E
  final app `f14f598a...`.

---

## 9. Gate G4 status

**Gate G4: NOT DECLARED.** The record section 6.1/6.8, the cycle log and this report all leave G4
undeclared. P4-F adds the static guards, Phase 4 documentation and the final package; it does not
declare the gate. The independent auditor decides P4-F and Gate G4 on independently reproduced
evidence.

---

## 10. Verdict and attestation

**P4-F QA/QC verdict at `f9fec76` (historical): PASS WITH FINDINGS.** The guards, documentation and
final package satisfy the P4-F scope; all required matrices and package checks are green, and the
required falsification mutants are caught. The findings QA-P4F-01..05 are non-blocking guard-depth
and wording issues; none is an application defect or a false current G4 declaration. The amended
PASS verdict after the QA remediation is in the addendum below.

Attestation:

- App blob/SHA-256/byte/CRLF/line identity as stated in section 2, re-verified after every mutant
  run.
- `git diff ed8a461..HEAD -- scripts/notebook-studio.html` empty; plan blob `9941b6ba...` unchanged;
  no prior QA/audit report modified.
- Static guards 6/6; full matrix 670/670 (clean rerun; first pass 666/670 with four environment-only
  Firefox boot timeouts); stability 30/30; rollback 2/2; `--list` 670 tests in 18 files; inline
  script 198,697 chars; spec parse and `git diff --check` clean.
- Every temporary mutant was restored with `git checkout -- <path>`; the final tree is clean and the
  app identity is unchanged.
- The only repository change from this review is this report.
- Gate G4 is not declared by this report.

---

## Addendum (2026-12-04): QA-P4F-01..05 closure on `633a6e6`

Reviewed remediation HEAD **`633a6e6a43b80d7251f85f468b6e446cfd35de0c`** ("Phase 4 P4-F QA
remediation: strict G4 status, §6.4 identity, plan LF pin, trust wording (QA-P4F-01..05)") on top of
this report's commit `ef2457d` and the reviewed `f9fec76`. Branch `wp/phase1`, origin `b2883f5`;
working tree clean at the start and after every run. The app is unchanged; only the guard, record,
trust model and cycle log changed.

| Item | Value |
| --- | --- |
| Remediation HEAD | `633a6e6a43b80d7251f85f468b6e446cfd35de0c` |
| App git blob | `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` |
| App SHA-256 (CRLF working tree) | `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` |
| App bytes / CRLF / lines | 241,891 / 6,047 / 6,048 |
| Plan git blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` |
| Plan LF SHA-256 / LF bytes | `0ADF89542ACF3B9CDE0EEBD7C94542668CFA3CE1C8CD748B4F84DEF442A17B74` / 35,867 |
| Plan CRLF working-tree bytes | 36,116 |

`git diff ef2457d..HEAD -- scripts/notebook-studio.html` is empty. The remediation commit touches
only `tests/phase4-f-static-guards.spec.js`, the implementation record, the trust model and the cycle
log. `git diff --stat ef2457d..HEAD -- docs/audit` is empty: no prior QA/audit report was modified.
Record §6.9 exists and describes the five closures.

### A.1 Independent counts

| Check | Result |
| --- | --- |
| Static guards (S5-28..30), Chromium + Firefox | **6/6 passed** (1.0 s) |
| Full committed matrix | **670/670 passed** (7.5 min) at `--workers=4` |
| Stability (P4-F, `--repeat-each=5`) | **30/30 passed** (4.3 s) |
| Rollback compatibility | **2/2 passed** (5.5 s; the first Firefox attempt hit the documented 60 s CodeMirror boot timeout, no assertion failure; rerun green) |
| `npx playwright test --list` | **670 tests in 18 files** |
| Inline script / spec parse / `git diff --check` | OK: inline **198,697** chars; spec parse OK; diff check clean |

The full matrix passed on the first attempt in this re-review, unlike the earlier review's first pass
(666/670, four Firefox boot timeouts). The rollback first attempt reproduced that same environment
boot-timeout class once; the immediate rerun was 2/2 and no assertion failed.

### A.2 Rebuilt QA survivors and closure evidence

Each mutation was applied to the committed remediation files, the full static guard was run, the
file was restored with `git checkout -- <path>`, and the clean tree/app blob were re-verified.

| # | Mutation | Observed | Guard |
| --- | --- | --- | --- |
| a | Corrupt only the §6.4 app-identity byte count (`241,891` -> `241,892`) | 2 failed / 4 passed | **S5-29 2/2** |
| b | Append a line-start `Gate G4: DECLARED` with no auditor decision document | 2 failed / 4 passed | **S5-29 2/2** |
| c | Corrupt a pinned peer SHA-256 in the protocol document | 2 failed / 4 passed | **S5-29 2/2** |
| d | Convert the plan working tree from CRLF to LF (blob/content unchanged) | **6/6 passed** | line-ending independence verified |
| e | Auditor decision `Gate G4: DECLARED` plus record status `DECLARED` (positive path) | **6/6 passed** | declaration path verified |

The three original survivors are therefore closed: the §6.4 table-anchored identity catches (a), the
strict status marker/exact-line rule catches (b), and the peer SHA pins catch (c).

### A.3 Finding-by-finding closure

| Finding | Remediation verified | Independent evidence | Status |
| --- | --- | --- | --- |
| QA-P4F-01 | S5-29 reads one `Gate G4 status:` marker and rejects a line-start coder-side `Gate G4: DECLARED`; the decision document is checked separately. | Mutant (b) fails S5-29 2/2; positive decision + record path passes 6/6. | **CLOSED** (see QA-P4F-06 observation) |
| QA-P4F-02 | App identity is asserted inside the §6.4 table; plan is pinned by git blob `9941b6ba...` and LF SHA-256 `0ADF8954...` / 35,867 LF bytes. | Mutant (a) fails S5-29 2/2; CRLF checkout passes 6/6; LF-converted plan passes 6/6. | **CLOSED** |
| QA-P4F-03 | Trust §6.2 now says the decoded 2 MiB PNG cap is enforced on import, not export. | Diff read against `buildJupyterOutputs`/`importJupyterOutputs`; wording now matches the code. | **CLOSED** |
| QA-P4F-04 | Trust §6.4 and record §4.3 now say a non-acking v1 peer consumes the shared queue entry while the sender stays `Queued…`. | Diff read against protocol Addendum A (`queueAfterDelivery: []`, sender `Queued for NOTEPAD (not yet acknowledged)`). | **CLOSED** |
| QA-P4F-05 | S5-28 asserts the exact `gemini_studio_*` key set, `showOpenFilePicker`/`showSaveFilePicker`/`AbortError`; S5-29 pins both peer SHA-256 values. | Mutant (c) fails S5-29 2/2; key-set/picker assertions read in the guard; runtime picker rows remain green. | **CLOSED** (S5-30 row coverage remains textual by design, as record §6.9 states) |

### A.4 New non-blocking observation: QA-P4F-06 (Informational)

QA-P4F-01's original false-pass is closed, but the remediation's decision-document regex introduces
a false-failure edge and the record's prose wording is broader than the check:

- **Negative decision misread.** The decision check is
  `/Gate\s+G4[^\n]{0,20}DECLARED/i`. A temporary P4-F decision document containing the established
  negative form `**Gate G4: NOT DECLARED.**` (the form the P4-E auditor used) makes the guard treat
  the decision as affirmative; because record §6.8 correctly says `NOT DECLARED`, S5-29 fails
  **2/2**. This is a false failure, not a false declaration, and the current no-decision state is
  unaffected.
- **"Any prose" wording.** Record §6.9 says S5-29 "rejects any `Gate G4: DECLARED` prose"; the check
  rejects only a standalone exact line (`^\s*Gate G4:\s*DECLARED\s*$`). Appending
  `Gate G4: DECLARED.` (period), or a bold/bullet variant, passes **6/6** because it is treated as
  prose. The guard code comment says prose is not a declaration by design; the record wording should
  say "standalone exact line" or the check should be broadened.
- **Recommendation:** treat a decision as affirmative only when it contains the agreed affirmative
  form and does not contain `NOT DECLARED` / `remains NOT DECLARED`; align record §6.9 with the
  exact-line behaviour. This is non-blocking for the current truthful `NOT DECLARED` state and does
  not reopen QA-P4F-01..05.

### A.5 Amended verdict and attestation

**P4-F QA/QC verdict (amended 2026-12-04): PASS.** QA-P4F-01..05 are **CLOSED** against `633a6e6`;
the historical findings remain in section 7 for the record. QA-P4F-06 is a new non-blocking
informational observation about a future negative auditor decision and the record's "any prose"
wording. Gate G4 remains **NOT DECLARED**; only the independent auditor may declare it.

Attestation:

- All three rebuilt QA survivors now fail S5-29 2/2; the plan passes on both CRLF and LF forms; the
  positive declaration path passes 6/6.
- Static guards 6/6; full matrix 670/670; stability 30/30; rollback 2/2 after one environment-only
  Firefox boot timeout; `--list` 670 tests in 18 files; inline 198,697 chars; spec parse and
  `git diff --check` clean.
- App blob/SHA-256/bytes and plan blob/LF SHA-256/bytes as stated above; every temporary mutant was
  restored and the final tree is clean.
- No prior QA/audit report was modified in the remediation commit; the only repository change from
  this re-review is this addendum to the QA report.
