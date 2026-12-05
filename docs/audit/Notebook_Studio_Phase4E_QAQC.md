# Notebook Studio - Phase 4 P4-E independent QA/QC report

**Scope:** failure UX and exported-HTML reopen safety (N17, N12): the
`scripts/notebook-studio.html` failure-UX block (`copyTextToClipboard`,
`copyErrorText`, `downloadFile`, `reportDownloadOutcome`, the four export
handlers, both recovery-download handlers, `downloadNotebookBackup`,
`deliverSaveSnapshot`, the native-save fallbacks, and the open-picker error
log), plus `tests/phase4-e-failure-ux.spec.js` rows S5-23/23b/23c, S5-24a/b/c,
S5-25/25b, S5-26 and S5-27.

Reviewer: independent QA/QC (spawned reviewer; not the P4-E coder and not the
Phase 4 auditor). Date: 2026-12-04. Repository `C:\Git\notebook_studio`, branch
`wp/phase1`, HEAD **`dce5864442774cc769b05d45fd312a9538097766`** ("Phase 4 P4-E:
failure UX, download/clipboard/picker truthfulness, HTML reopen (N17, N12)") on
top of `0bfb367` (P4-D auditor amendment), with `origin/wp/phase1` at
`b2883f5`. The working tree was clean at the start and end of the review; the
only repository change made by this review is this report.

**P4-E QA/QC verdict: PASS WITH FINDINGS.**
All 40 P4-E combinations pass (10 tests x 2 browsers x 2 origins), the
byte-exact pre-P4-E control fails exactly the five intended rows on all four
combinations (20 failed / 20 passed), all requested prior suites and the full
matrix pass, and no exploitable application defect was found in the reviewed
failure-UX paths. Nine of the ten requested independent mutants are caught. One mutant
(clipboard success shown before the write resolves) survives, and a targeted
literal variant of the unsaved-flag mutant also survives: both expose
test-coverage gaps, not application bugs. A third, informational finding notes
that the HTML export interpolates the language label unescaped even though the
handoff says it is escaped; every reachable language value is canonicalized, so
the exported file remains script-free in practice.

**Gate G4 is not declared by this report.** P4-E contributes the failure-UX,
download/clipboard/picker truthfulness, save-fallback honesty and HTML-reopen
evidence only. P4-F (static guards, documentation, final package) is not
implemented. Declaration belongs to the independent auditor.

---

## 1. Reviewed submission and scope

- **Commit under review:** `dce5864`; parent `0bfb367` (P4-D final app).
- **Commit file set (4 files):**
  - `scripts/notebook-studio.html`
  - `tests/phase4-e-failure-ux.spec.js` (new, 493 lines)
  - `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md`
  - `docs/remediation/Notebook_Studio_Cycle_Log.md`
- **Application scope reviewed:** the failure-UX areas listed above, plus the
  surrounding export builders (`exportOutputBlockHtml`, `exportOutputHtml`,
  `escapeHtml`, `sanitizeMarkdownHtml`), the import normalizers needed to reason
  about the HTML language label (`normalizeCellRaw`, `normalizeImportLanguage`,
  `normalizeBusLanguage`), and the save-state flag machinery
  (`unsavedNotebookIds`, `saveState`, `editSerial`, `reportNativeSaveOutcome`).
- **Test scope reviewed:** all ten P4-E tests, both origins, both browsers, and
  every labeled test-side double (download anchor/URL spies, clipboard,
  pickers, hidden file input).
- **Explicitly out of scope / not implemented:** P4-F. No P4-F behavior is
  claimed or reviewed.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md`
  section 7 and Gate G4; handoff sections 3.5, 9, 12 and 13; implementation
  record section 5; the P4-E cycle-log entry; prior QA/audit reports. None was
  modified by this review.

---

## 2. Identity and no-unrelated-change verification

Independently derived from git and the working tree, before and after all test,
control and mutant runs:

| Item | Value |
| --- | --- |
| HEAD | `dce5864442774cc769b05d45fd312a9538097766` |
| App git blob (`git hash-object`, also `HEAD:scripts/notebook-studio.html`) | `d08abd8aae0f8e5b6bfd589a96584fd4a47ef753` |
| App SHA-256 (CRLF working tree) | `54619A66684AFF59994EA5EB31FF30D0B302B4CBE51FB4234DA11E71BF508426` |
| Bytes (CRLF working tree) | **241,879** |
| CRLF pairs / logical lines | **6,047 / 6,048** |
| Pre-P4-E control blob | `69a5cfc4e5e90b14a899f91672e008809096cb66` |
| Pre-P4-E temp copy SHA-256 (LF extraction actually used by the control) | `16AF320947934363B827081A7FC9EF300C532D01584808224A3617519B2BACA6` |
| Pre-P4-E record SHA-256 recomputed on a CRLF checkout | `C34CC2F85683D577AE3C91BB7BA6E8E0C51B70BA5B4B4B9875375E8619565F31` (matches record section 5.4) |

The working-tree byte count / CRLF / line identity and the record's CRLF-based
pre-P4-E row are internally consistent (LF blob bytes plus one byte per newline
for the CRLF checkout).

**Diff confinement.** `git diff` from blob `69a5cfc4` to the candidate blob
touches exactly 14 hunks, all in the reviewed failure-UX areas: the clipboard
helper and one copy call site; the two recovery-download handlers; the four
export handlers; `downloadFile`/`reportDownloadOutcome`; the open-picker error
log; `downloadNotebookBackup`; `deliverSaveSnapshot` and the four native-save
fallback branches. There is no storage-key, schema, export-content, import,
renderer, P3-lifecycle or Studio Bus change; `git diff ... | Select-String
'np_|formatVersion|NB_FORMAT|localStorage|BroadcastChannel|studioBus'` returns
nothing. The HTML export builder itself (`escapeHtml` usage, output-block
escaping, plot data-URI validation, HTML/CSS omission notes) is unchanged.

**No test hooks / no skips.** The app contains no `__dl`, `__picker`, `__p4e`,
`__pwned`, `__nbTest` or `data-test` hook. No spec in `tests/` contains
`.skip(` or `.only(` (count 0).

---

## 3. Method and commands

All suites were run at `--workers=4` with `--reporter=line`, sequentially (one
suite at a time) on this Windows host; no auditor or other suite was running
concurrently. Test doubles are installed at labeled browser API boundaries
(`URL.createObjectURL`/`revokeObjectURL`, `HTMLAnchorElement.prototype.click`,
`navigator.clipboard`, `showOpenFilePicker`/`showSaveFilePicker`,
`HTMLInputElement.prototype.click` for `#fileInput`); the real UI is driven for
everything else.

```text
npx playwright test tests/phase4-e-failure-ux.spec.js --workers=4
NB_APP_PATH=<temp pre-P4-E copy> npx playwright test tests/phase4-e-failure-ux.spec.js --workers=4
npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --workers=4
npx playwright test tests/phase2-qa-strengthening.spec.js tests/phase2-security.spec.js --workers=4
npx playwright test tests/phase2b-js-isolation.spec.js --workers=4
npx playwright test tests/phase3-f-static-guards.spec.js --workers=4
npx playwright test tests/phase4-a-format.spec.js --workers=4
npx playwright test tests/phase4-b-jupyter.spec.js --workers=4
npx playwright test tests/phase4-c-markdown.spec.js --workers=4
npx playwright test tests/phase4-d-studio-bus.spec.js --workers=4
npx playwright test --workers=4
npx playwright test tests/phase4-e-failure-ux.spec.js --repeat-each=5 --workers=4
npx playwright test tests/phase1-rollback.spec.js --workers=4
npx playwright test --list
node --check tests/phase4-e-failure-ux.spec.js
git diff --check; git diff --check 0bfb367 HEAD
node --check <extracted 198,685-char inline script>
```

Method note: an initial P4-A/P4-B invocation overlapped accidentally; both were
rerun sequentially, and every count reported below is from the clean sequential
run. One earlier background wrapper produced empty logs (a PowerShell native
stderr/`$ErrorActionPreference` interaction); those runs executed no tests and
were discarded, and every group was rerun directly with the commands above.

---

## 4. Results

### 4.1 P4-E matrix and negative control

| Check | Result |
| --- | --- |
| P4-E matrix | **40/40 passed** (21.8 s): 20 Chromium / 20 Firefox, 20 `file://` / 20 loopback HTTP |
| Negative control, byte-exact P4-D app (`69a5cfc4...`) | **20 failed / 20 passed** (1.7 min): S5-23, S5-24a, S5-24b, S5-25b and S5-26 fail on all four browser/origin combinations |
| Control locks | S5-23b, S5-23c, S5-24c, S5-25 and S5-27 pass on all four combinations |

The per-browser/per-origin count is exact: 10 tests x Chromium/Firefox x
file/http = 40; the failure list contains exactly 5 rows x 4 combinations.

### 4.2 Regressions, full matrix, stability, rollback

| Suite | Result |
| --- | --- |
| P1 (`phase1-import` + `phase1-persistence`) | **232/232 passed** (3.2 min) |
| P2-A (`phase2-qa-strengthening` + `phase2-security`) | **82/82 passed** (32.0 s) |
| P2-B (`phase2b-js-isolation`) | **66/66 passed** (40.8 s) |
| P3-F (`phase3-f-static-guards`) | **6/6 passed** (857 ms) |
| P4-A (`phase4-a-format`) | **36/36 passed** (25.7 s) |
| P4-B (`phase4-b-jupyter`) | **28/28 passed** (32.9 s) |
| P4-C (`phase4-c-markdown`) | **16/16 passed** (11.2 s) |
| P4-D (`phase4-d-studio-bus`) | **24/24 passed** (26.6 s) |
| Full committed matrix | **664/664 passed** (7.3 min) at `--workers=4` |
| Stability (P4-E, `--repeat-each=5`, 4 workers) | **200/200 passed** (1.7 min) |
| Rollback compatibility | **2/2 passed** (5.0 s) |
| `npx playwright test --list` | **664 tests in 17 files** |
| Inline script / spec parse / `git diff --check` | OK: inline 198,685 chars; spec parse OK; both diff checks clean |

Per-file `--list` counts: `phase1-import` 52, `phase1-persistence` 180,
`phase1-rollback` 2, `phase2b-js-isolation` 66, `phase2-qa-strengthening` 28,
`phase2-security` 54, `phase3-b-pyodide-queue` 24, `phase3-c-run-all` 28,
`phase3-determinism` 28, `phase3-d-retention` 32, `phase3-e-runtime-limits` 20,
`phase3-f-static-guards` 6, `phase4-a-format` 36, `phase4-b-jupyter` 28,
`phase4-c-markdown` 16, `phase4-d-studio-bus` 24, `phase4-e-failure-ux` 40.

No test assertion failed in any committed-suite run and no retry was needed;
the only failures in this review were the intended negative-control and mutant
runs. The record's previously noted eight Firefox 60 s CodeMirror boot timeouts
did not reproduce on the clean run.

---

## 5. Control classification: honest

The record's section 5.6/5.7 classification matches the independent control
exactly:

| Row | Pre-P4-E control | Classification | Honest? |
| --- | --- | --- | --- |
| S5-23 | fail 4/4 | discriminator (unconditional success toast / uncaught download throw) | yes |
| S5-23b | pass 4/4 | lock (old code already revoked after click) | yes |
| S5-23c | pass 4/4 | lock (old HTML export already script-free) | yes |
| S5-24a | fail 4/4 | discriminator (old code had no clipboard rejection catch) | yes |
| S5-24b | fail 4/4 | discriminator (old code silently did nothing with no clipboard API) | yes |
| S5-24c | pass 4/4 | lock (old success copy path worked) | yes |
| S5-25 | pass 4/4 | lock (old cancel paths were already silent) | yes |
| S5-25b | fail 4/4 | discriminator (old open-picker error was not logged) | yes |
| S5-26 | fail 4/4 | discriminator (old fallback-download failure was not surfaced) | yes |
| S5-27 | pass 4/4 | lock (old format errors were already explicit and atomic) | yes |

The five passing control rows are genuine pre-green locks, not weakened
assertions; the five failing rows are non-vacuous discriminators. The one nuance
is S5-24c: as a lock it establishes the success text and exact copied text, but
it does not establish the "success only on resolve" timing sub-claim (finding
QA-P4E-01).

---

## 6. Semantic review (adversarial)

**Download contract.** `downloadFile` (line 4580) validates that content and
filename are strings and filename is non-empty, creates the Blob/URL/anchor,
clicks inside a `try/finally` that removes the anchor, returns `{ ok: true }`
only after the click attempt, catches Blob/URL/anchor/click throws as
`{ ok: false, error }`, and revokes the object URL in `finally` only when a URL
was created (i.e. after the click attempt, never before). It never calls
`showToast`. All four exports route through `reportDownloadOutcome`, which
toasts success only on `result.ok` and otherwise shows `Export failed: <reason>`
and logs one entry. Both recovery handlers and `downloadNotebookBackup` check
the outcome before toasting success. No false-success path was found.

**Clipboard.** `copyTextToClipboard` (line 1510) checks
`navigator.clipboard.writeText`, catches synchronous throws, and attaches both
`.then(success)` and `.catch(failure)` to `Promise.resolve(pending)`; success is
shown only in the resolve handler. Both call sites (per-cell Copy at line 3088
and error-log Copy via `copyErrorText`) use it. The denied, absent and success
strata are honest and the rejection is handled; no unhandled rejection was
observed in the app.

**Pickers.** Open cancel (`AbortError`) returns silently; a non-cancel open
error logs `File picker failed: ...` before clicking the hidden input; save
cancel is silent; a non-cancel save error falls back to `deliverSaveSnapshot`;
read/parse errors produce the explicit `Error opening file: ...` and one log
entry without mutation. `deliverSaveSnapshot` returns before deleting the flag
when the download fails, and every native-save fallback uses it. On failure the
unsaved flag is kept; on success it is cleared only when `editSerial` still
equals the captured serial. No cleared-flag-after-failed-save path was found in
the app.

**HTML export.** Source and title are `escapeHtml`-escaped; HTML/CSS previews
are replaced by notes; Markdown output goes through the fail-closed DOMPurify
wrapper; plots require the strict `data:image/png;base64` regex; unknown blocks
are dropped. The only unescaped interpolation is the language label
(`cell.language.toUpperCase()`), discussed in QA-P4E-03; every reachable
language value is canonical, so no live raw HTML/CSS/script path exists.

**Independent hostile reopen.** I built a workspace with the hostile string
`</pre><script>window.__pwned=1</script><img src=x onerror="window.__pwned=2">`
in both a Markdown cell and a JavaScript cell, ran an HTML cell so the preview
note would be emitted, exported HTML through the real UI, wrote the download to
a temp file and opened it with `page.goto(file:///...)`. Result: title
`qa-hostile.nb`; **0 scripts, 0 iframes, 0 script-or-iframe elements**;
`window.__pwned` undefined; both hostile tags visible as body text; HTML-preview
omission note present; no exporter or reopen page errors. The exported file is
1,549 bytes and contains no active content.

---

## 7. Independent mutants (TEMP copies)

Each mutant was applied to a copy of the committed app in
`%TEMP%\opencode\mutant-*.html` and run against the full P4-E spec (40
combinations); the repository app blob was re-verified afterwards
(`d08abd8...`, SHA-256 `54619A...`, 241,879 bytes).

| # | Mutation | Caught by | Result |
| --- | --- | --- | --- |
| a | always take the success branch in `reportDownloadOutcome` | S5-23 (4/4) | 4 failed / 36 passed |
| b | revoke the object URL before the click attempt | S5-23b (4/4); collateral S5-23c (4/4), S5-25b (3/4), S5-26 (3/4) | 14 failed / 26 passed |
| c | replace the clipboard rejection `.catch` with `.then` (rejection unhandled; failure body runs on success) | S5-24a (4/4) and S5-24c (4/4) | 8 failed / 32 passed |
| d | bypass the clipboard API availability check | S5-24b (4/4) | 4 failed / 36 passed |
| e | show the clipboard success toast before the write resolves | **none** | **40/40 passed (SURVIVOR)** |
| f | treat save-picker cancel as a fallback download | S5-25 (4/4) | 4 failed / 36 passed |
| g | clear and persist the unsaved flag before the download outcome | S5-26 (4/4) | 4 failed / 36 passed |
| g2 | clear the unsaved flag in memory only (literal requested mutation) | **none** (targeted S5-26 run) | **4/4 passed (SURVIVOR)** |
| h | skip the open-picker error log | S5-25b (4/4) | 4 failed / 36 passed |
| i | stop logging rejected import formats | S5-24c (4/4), S5-25b (4/4), S5-27 (4/4) | 12 failed / 28 passed |
| j | embed hostile cell source raw in the HTML export | S5-23c (4/4) | 4 failed / 36 passed |

Mutant (b) produced extra failures because an early revoke cancels the real
download in some combinations (console `Not allowed to load local resource` /
Firefox security error / one 120 s wait). Mutant (i) produced extra failures
because removing the parse-error log also removes the row S5-24c uses for its
error-log copy and the log increment S5-25b asserts.

The (e) survivor was confirmed with a timing probe: with a clipboard double
that rejects after 400 ms, the committed app shows no toast at 0 ms and 150 ms
and `Copy failed: denied-delayed` at 750 ms; the mutant shows
`Cell code copied to clipboard` at 0 ms and 150 ms before the failure. The
committed `S5-24a` polls only the final failure toast and `S5-24c` uses an
immediately resolving write, so neither observes the transient false success.

The g2 survivor was confirmed by a targeted S5-26 run (4/4 passed): S5-26
asserts the persisted `np_notebook_state` flag, so an in-memory-only clear
(without `saveState`) is invisible to it. The persisted-clear variant (g) is
caught 4/4.

---

## 8. Findings

### QA-P4E-01 - Low - S5-24c does not discriminate "success only on resolve"

- **Evidence:** mutant (e) (success toast before the write resolves) passes the
  full P4-E matrix 40/40. The timing probe above shows the mutant's false
  success at 0/150 ms while the committed app waits for the write. S5-24a only
  polls the final failure toast, and S5-24c's clipboard double resolves
  immediately.
- **Impact:** the handoff section 3.5 and record section 5.5 claim "success
  only on resolve"; the current rows do not prove that timing.
- **Recommendation:** add a delayed clipboard double (resolve after a short
  delay / reject after a short delay) and assert that no success toast exists
  before settlement; or amend the record wording to say the tests cover the
  success/failure content, not the timing. The application code itself is
  correct.

### QA-P4E-02 - Low - S5-26 asserts the persisted flag, not the in-memory flag

- **Evidence:** g2 (in-memory `unsavedNotebookIds.delete` on a failed fallback
  download, no `saveState`) passes S5-26 4/4. The persisted-clear variant (g)
  fails S5-26 4/4. The committed code clears only after `outcome.ok`, so this is
  a test-depth gap, not an app bug.
- **Impact:** an in-memory-only clear could later be persisted by an unrelated
  `saveState()` without an edit, losing the unsaved indicator; the current row
  would not catch that.
- **Recommendation:** assert an observable unsaved state (the tab/status
  indicator) or force a `saveState()` without changing `editSerial` and
  re-read the flag; alternatively document that S5-26 covers only the durable
  flag. Low risk because the committed path is correct.

### QA-P4E-03 - Informational - HTML export language label is interpolated unescaped

- **Evidence:** `exportHtml` builds the cell header with
  `... + cell.language.toUpperCase() + ...` (line 4482) without `escapeHtml`,
  while handoff section 9.1 says the language label is escaped. All reachable
  values are canonicalized: `normalizeCellRaw` accepts only
  `CANONICAL_LANGUAGES`/aliases and defaults to `python` (lines 2428-2438);
  Jupyter import uses `normalizeImportLanguage`; the Studio Bus uses
  `normalizeBusLanguage`; the language `<select>` exposes only the eight
  canonical values. No crafted `.nb`, `.ipynb`, bus payload or UI action can
  reach a hostile label, and the independent reopen is script-free.
- **Impact:** defense-in-depth/documentation only today; a future language
  source or a weakened normalizer could make the label an injection point.
- **Recommendation:** wrap the label in `escapeHtml(cell.language)` and add the
  corresponding static guard in P4-F, or correct the handoff wording. This is
  pre-existing export content code, not a P4-E regression.

No finding is a false success, an unhandled rejection, a cleared flag after a
failed save, or an exploitable raw-HTML/CSS/script export in the committed app.

---

## 9. Residuals and limits

- Browser-level download blocking that silently does nothing remains
  undetectable; only a thrown URL/anchor operation is observable. Documented in
  the record and exercised by the `URL.createObjectURL` throw.
- S5-23 exercises the `createObjectURL` throw; the anchor `click()` throw branch
  shares the same `try/catch/finally` but is not separately forced.
- Clipboard doubles exercise the app contract; real browser permission prompts
  are outside the matrix.
- The HTML reopen uses a local temp file on `file://`; remote hosting serves the
  same static, script-free document.
- S5-24c timing and S5-26 in-memory flag depth are the QA-P4E-01/02 gaps.
- The language-label escaping gap is QA-P4E-03.
- The record's earlier first-attempt `656/664` Firefox boot-timeout observation
  did not reproduce here; this review's clean full-matrix run was 664/664 with
  no assertion failures.

---

## 10. Gate G4 status

**G4 is not declared.** The remediation plan defines G4 around format round
trips, Jupyter validation, at-most-once cross-studio delivery, accurate
fail/retry states, export fidelity/safe snapshots, and no regressions. P4-E
contributes the failure-UX truthfulness, download/clipboard/picker/save-state
evidence and the live HTML-reopen proof. The independent auditor has not yet
declared G4 (no P4-E auditor decision exists), and P4-F (static guards,
documentation, final package) remains unimplemented; `tests/phase4-f-*.spec.js`
does not exist. Gate declaration belongs to the auditor after P4-F.

---

## 11. Verdict and attestation

**P4-E QA/QC verdict: PASS WITH FINDINGS.** The implementation satisfies the
failure-UX contract and the exported HTML is script-free on reopen; all required
matrices, controls, regressions and stability runs are green. The findings are
non-blocking test-depth/documentation gaps (QA-P4E-01/02/03) and should be
closed or explicitly accepted before G4.

Attestation:

- App blob/SHA-256/byte/CRLF/line identity as stated in section 2, re-verified
  after the control and mutant runs.
- Negative-control temp copy is byte-exact blob `69a5cfc4...`
  (`git hash-object --no-filters`).
- No storage key/schema/export-content/import/renderer/P3/Studio Bus change; no
  app test hooks; no `.skip`/`.only`.
- No prior QA/audit report was modified (`git diff --stat HEAD -- docs/audit`
  is empty).
- The only repository change from this review is this report.
