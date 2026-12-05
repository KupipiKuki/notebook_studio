# Notebook Studio - Phase 5 P5-D independent QA/QC report

**Scope:** P5-D control inventory, denied permissions/fallbacks and the Mermaid/MathJax decision (S6-17, S6-18, S6-20): the new `tests/phase5-d-inventory-permissions.spec.js`, the P5-D additions to `docs/security/Notebook_Studio_Trust_Model.md` section 8 and `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` section 4, and the cycle-log entry. The shipped app is unchanged from the P5-C final build.

Reviewer: independent QA/QC (spawned reviewer; not the P5-D coder and not the Phase 5 auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD **`a1a297efa902743c760d40b469517bf484346fa2`** ("P5-D: control inventory, denied-permissions and Mermaid decision (S6-17/S6-18/S6-20)") on top of `847d743e4810db1c867ac56fbdd97c1adec34b81` (P5-C editorial). The working tree was clean at the start and after every run; the only repository change made by this review is this report.

**P5-D QA/QC verdict: PASS WITH FINDINGS.** The new rows pass on both browsers and both origins, the required mutants are caught, the app is byte-identical to the reviewed P5-C final build, and every submitted evidence count that this review reproduced is accurate. S6-18 and S6-20 are substantively strong. The findings are in S6-17's inventory completeness/doc consistency (one Medium: a wrong trust-model row still passes) plus Low test-strength/documentation issues (one-directional inventory, uncovered names, a wrong evidence citation, a substring permission guard) and Informational limitations. No current application defect, no false pass, and no Gate G5 declaration.

**Gate G5 is NOT declared by this report.** Only the independent auditor may declare G5 on independently reproduced evidence.

---

## 1. Reviewed submission and scope

- **Commit under review:** `a1a297efa902743c760d40b469517bf484346fa2`; parent `847d743e4810db1c867ac56fbdd97c1adec34b81`.
- **Commit file set (4 files, +535/-0):**
  - `tests/phase5-d-inventory-permissions.spec.js` (new, 390 lines).
  - `docs/security/Notebook_Studio_Trust_Model.md` (+75 lines, section 8).
  - `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` (+65 lines, section 4).
  - `docs/remediation/Notebook_Studio_Cycle_Log.md` (+5 lines, one P5-D entry).
- **No app change:** `git diff 847d743..a1a297e -- scripts/notebook-studio.html` is empty; the app blob remains `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`. The workflow, plan, existing tests, rollback fixture and prior audit reports are unchanged.
- **Scope reviewed:** S6-17 (control inventory), S6-18 (denied permissions/fallbacks and no new permission), S6-20 (Mermaid/MathJax decision and mermaid-fence rendering), the trust-model section 8 tables/decision, the record/cycle-log claims, and the submitted evidence counts.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md` section 8 and Gate G5; `docs/remediation/Notebook_Studio_Phase5_Handoff.md` sections 8 and 13 (S6-17/S6-18/S6-20); implementation record section 4; trust model section 8; `tests/helpers.js`; prior P5-C and P4-F QA/audit reports.

---

## 2. Identity, diff confinement and invariants

Independently derived from git and the working tree before and after every run:

| Item | Value |
| --- | --- |
| HEAD | `a1a297efa902743c760d40b469517bf484346fa2` |
| Parent | `847d743e4810db1c867ac56fbdd97c1adec34b81` |
| Branch | `wp/phase1` |
| App git blob | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| App SHA-256 (CRLF working tree) | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| App bytes | **256,613** |
| CRLF pairs / logical lines | **6,373 / 6,374** |
| Plan blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |
| P5-D spec blob | `67cdbeb707c6cebc3aeaf5f28754f50e7fbf4c41` |
| Trust-model blob | `e8e795099b125f7c57d92b19fe113b0d4b4307c2` |
| Record blob | `e7aa24daa3912cec92fede374ec28abc062f90b2` |
| Workflow | unchanged (not in the commit) |

**Diff confinement.** `git diff --stat 847d743..a1a297e` reports the four files above and nothing else. The app diff is empty; the app is byte-identical to the P5-C final build (`84342be6...`). No storage key, `schemaVersion`, Studio Bus constant, output-persistence rule, editor lifecycle, dependency, CDN or permission changed (the app did not change at all). The batch is documentation plus a new test spec.

**Invariants re-checked in the live source:** `STATE_KEY = 'np_notebook_state'`, `SCHEMA_VERSION = 1`, `BUS_SCHEMA_VERSION = 2`, no output persistence, and the same CDN/dependency set. Because the app is unchanged, these are inherited unchanged from P5-C; they are also asserted by the P1-P4 suites in the full run.

---

## 3. Method and independently reproduced evidence

Environment: Windows host, Node `v24.20.0`, Playwright `1.65.1`, Chromium and Firefox projects from `playwright.config.js`. Commands were run from the repository root. No other browser suite ran concurrently with the P5-D spec, stability, Phase 4F or rollback runs; the optional full-matrix run was the only long run in progress. No result below is a timeout or CDN-noise result.

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 208,160 chars** (matches the record) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (11.8 s): S6-17/S6-18/S6-20 x 2 origins x 2 browsers |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (633 ms) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (4.9 s) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --repeat-each=5 --workers=4` | **60/60 passed** (41.7 s) |
| `npx playwright test --workers=2` (optional full matrix) | **750/750 passed** (14.6 min), including rollback 2/2 |
| `npx playwright test --list` | **750 tests in 22 files** |
| `node --check tests/phase5-d-inventory-permissions.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity (blob / SHA-256 / bytes / CRLF / lines) | **`84342be6...` / `7220600B...` / 256,613 / 6,373 / 6,374**, matching record section 4.2 and the cycle log |
| Working tree after all runs | **clean** (`git status --porcelain` empty, before this report) |

The P5-D spec contains no `.skip`, `.only`, `fixme` or fixed sleep; the only timeout is the handoff-permitted local `test.setTimeout(120000)`. All failures in the mutant runs below were assertion failures, not timeouts.

---

## 4. Test-strength analysis by row

### S6-17 - control inventory

**What is genuinely exercised.** On both origins/browsers the spec opens a two-notebook workspace containing a throwing JavaScript cell and a Markdown cell. It checks the hard-coded static set (`15` toolbar/installer/status selectors plus all `8` quick-add buttons) for presence, non-empty accessible name, non-empty role and programmatic focus; the tab list role, both tabs' `role=tab`/name/roving `tabindex`, and real `<button class="tab-close">` names/focus; `.cell-run-btn`/`.cell-lang-select` focus; all `.cell-action-btn` names and uniqueness; four export menu items after opening the menu (role, text, first-item focus); inspector and error-drawer buttons after opening the drawers; dynamically created error-log copy/dismiss buttons after a real thrown cell; the palette input/option names and `aria-activedescendant`; the four `role=status` live regions; and the global no-positive-`tabindex` scan. It then checks the trust-model section 8.1 heading and each inventory marker against the doc (all markers) and the app source (the simple `#id`/`.class` markers). No fixed sleep is used.

**What is sound.** The runtime assertions are real DOM checks on real rendered controls, and the throwing cell genuinely creates the dynamic error-log row. The `focus()` check proves a control can take programmatic focus, and the no-positive-`tabindex` scan is meaningful. The status/live elements are correctly excluded from the focusable control set (they are asserted only for `role=status`; the doc says they are announcement-only). The app-source checks catch a missing id/class string. The required positive-`tabindex` mutant fails 4/4.

**Gaps.**
- The doc/source match is **marker-only and one-directional**: `INVENTORY` is a hardcoded list, and the test only proves each listed marker appears in the doc and the app. It does not enumerate every actual toolbar button/cell action/status control, and it does not check that every control in the source is documented. A new undocumented control passes (mutant e).
- One documented row is factually wrong and still passes: see QA-P5D-01.
- Several documented controls are not checked for name/role: `.cell-run-btn` and `.cell-lang-select` are only focused; `#commandPaletteModal`, `#varInspectorDrawer`, `#errorLogDrawer` and `#cmdPaletteList` are not role/label-checked in S6-17; `#fileInput` is in `INVENTORY` but not in the runtime static set (it is `display:none`). Removing the run button's aria-label **and** its text leaves S6-17 green (mutant f).
- The name derivation is a heuristic (`aria-labelledby`, `aria-label`, `placeholder` for inputs/selects, else `textContent`) and the implicit-role map covers only button/select/input/anchor. It is not the ARIA accessible-name algorithm and it accepts placeholder-only inputs (mutant i). `focus()` proves programmatic focus, not a Tab stop; a control with `tabindex="-1"` passes (mutant j).
- Tabs/closes are rendered from a seeded workspace rather than created via the Add-tab button, though the DOM is genuinely created by the app's render path.

### S6-18 - denied permissions/fallbacks

**What is genuinely exercised.** The runtime row installs a labeled `navigator.clipboard` double whose `writeText` increments `window.__clipboardCalls` and rejects, clicks a real per-cell Copy action, waits for the toast `Copy failed: ...`, asserts exactly one `writeText` call, asserts `errorCount > 0` and asserts no `pageerror` and no unexpected console error. The source guard then rejects the enumerated permission APIs (Permissions API, `requestPermission(`, geolocation, `getUserMedia`, `getDisplayMedia`, `navigator.storage.persist`, `showDirectoryPicker`), and the doc guards require the section 8.2 heading and the key surface names. This genuinely exercises the honest failure path in the app: `copyTextToClipboard` detects the API, calls `writeText`, catches the rejection and shows/logs `Copy failed` (source lines 1672-1695). The required `void navigator.permissions;` mutant fails 4/4.

**Gaps.** The error-log assertion is a count, not the row's text/type; the writeText payload is not captured/compared (Phase 4 S5-24a/c covers the exact payload and success-after-resolve, so the suite as a whole covers it). The `pageerror` check stands in for an explicit `unhandledrejection` listener; the toast/catch path is the stronger proof here. The source guard is a short substring denylist, not an allowlist of permission surfaces: `new Notification(...)` and `navigator.share/usb/serial/bluetooth/hid/wakeLock/credentials`, `navigator.mediaDevices`, `clipboard.read/readText` are not covered (mutant g). The doc's "not requested" row is broader than the guard. The storage evidence citation is wrong (QA-P5D-04).

### S6-20 - Mermaid/MathJax decision

**What is genuinely exercised.** A Markdown cell containing a ```mermaid fence is rendered by the real Markdown pipeline. The test asserts the `<h1>` text, that the fence content is inside `pre code`, that no `.mermaid` and no `.katex` element exists inside the rendered view, that no console error mentions mermaid/MathJax/Katex, that the app error count is 0, and that the app source contains no `mermaid|mathjax|katex` marker. It also checks the section 8.3 decision markers ("not implemented", "separate", names) and the record markers. The `/* mermaid */` mutant fails 4/4. The decision text is accurate and non-overclaiming: it says not implemented, not part of this remediation, no dependency/script/global/stylesheet, and separate approval required.

**Gaps.** The DOM negative is only `.mermaid` and `.katex`; it does not check `mjx-container`/`.MathJax` DOM, `window.mermaid`/`window.MathJax`, or network requests. A `.mjx-container` span added to the Markdown render passes (mutant h). The source negative is marker-based; a future app comment mentioning Mermaid/MathJax would fail the guard, and a differently named MathJax asset would not match. The console filter is also backed by `mon.expectNone`, so an unrelated console error would still fail.

---

## 5. Prior-batch control and falsification mutants

**Prior-batch control.** The shipped app is byte-identical to the P5-C final build (`84342be6...`, SHA-256 `7220600B...`). There is therefore no independent behavioral prior-batch control for this batch; a P5-C-final control would be the candidate itself. The coder states this explicitly rather than claiming a separate control. That is honest. It also means the 12/12 is a new test suite over already-reviewed behavior; the mutants below are the non-vacuity evidence, not a before/after behavior comparison.

All mutants were applied to copies under `%TEMP%\opencode\p5d-mutants\`; no tracked app/test/doc file was edited. The app mutants were run with `NB_APP_PATH` (the HTTP server also serves the override bytes). Every temp file is removed after the runs. "Survivor" means the targeted row still passed.

| # | Temporary mutation | Row | Observed | Interpretation |
| --- | --- | --- | --- | --- |
| a | `tabindex="2"` on `#btnNewNotebook` | S6-17 | **4/4 failed** | Caught: the no-positive-tabindex assertion is non-vacuous |
| b | `void navigator.permissions;` in the IIFE | S6-18 | **4/4 failed** | Caught: the Permissions API denylist is non-vacuous |
| c | `/* mermaid */` in the IIFE | S6-20 | **4/4 failed** | Caught: the source negative is non-vacuous |
| d | remove `role="tablist"` from `#tabsList` (temp file `d2-tabs-role.html`) | S6-17 | **4/4 failed** | Caught: a checked documented role is non-vacuous |
| e | add `<button id="btnUndocumented">New Control</button>` | S6-17 | **4/4 passed** | **SURVIVOR** (QA-P5D-02): the scan is a hardcoded list, not a source-wide enumeration |
| f | run button with no aria-label and no text | S6-17 | **4/4 passed** | **SURVIVOR** (QA-P5D-03): `.cell-run-btn` name is not asserted |
| g | `function p5dNotify(){ return new Notification('p5d'); }` | S6-18 | **4/4 passed** | **SURVIVOR** (QA-P5D-05): notifications are not covered by the denylist |
| h | a `.mjx-container` span appended to the Markdown render | S6-20 | **4/4 passed** | **SURVIVOR** (QA-P5D-07): the DOM negative misses MathJax markers |
| i | remove `aria-label` from `#pkgInstallInput` (placeholder remains) | S6-17 | **4/4 passed** | **SURVIVOR** (QA-P5D-03): placeholder is accepted although the doc claims aria-label |
| j | `tabindex="-1"` on `#btnNewNotebook` | S6-17 | **4/4 passed** | **SURVIVOR** (QA-P5D-03): focus() is not a Tab-stop proof |
| probe | remove the static `aria-label` from `#btnThemeToggle` | S6-17 | **4/4 passed** | Not a survivor: the app re-applies the theme label at runtime (source line 1837), so the control still has a name |

The three required non-vacuity mutants (a-c) are caught 4/4, and the required aria-label/role removal is caught with d2. The theme-label probe is a legitimate pass rather than a survivor because the app's runtime code restores the label. The e-j survivors map to the findings below and show that the mutant set covers one assertion per row, not the row's full claim.

---

## 6. Findings

### QA-P5D-01 - Medium - The trust-model section 8.1 palette row is wrong, and the doc check cannot detect it

- **Evidence:** Trust model line 418 reads `| Palette | #commandPaletteModal | aria-labelledby | dialog (aria-modal) | ... |`. In the app, `#commandPaletteModal` is the overlay: `<div class="cmd-palette-overlay" id="commandPaletteModal" role="presentation">` (line 1542). The `role="dialog"`, `aria-modal="true"` and `aria-labelledby="cmdPaletteLabel"` are on the **child** `.cmd-palette` (line 1543). S6-17's doc check is only `expect(trust).toContain('#commandPaletteModal')` plus a substring check against the app source; it never asserts the row's role/name source. The committed spec passes 12/12 with this wrong row present, which directly demonstrates that a wrong doc entry still passes.
- **Impact:** the central S6-17 deliverable ("a documented inventory table matches the source") is not guaranteed. A reader of section 8.1 is told the overlay is the named dialog; it is not. The app's actual palette is accessible (the inner dialog is correct and P5-A S6-03 checks it), so this is a documentation/test-coverage defect, not an app defect.
- **Recommendation:** point the row at `#commandPaletteModal [role="dialog"]` (or `.cmd-palette`) and assert `role=dialog`, `aria-modal=true` and the `aria-labelledby` target in S6-17. Keep the overlay id only as the container row.

### QA-P5D-02 - Low - The inventory check is one-directional; an undocumented control survives

- **Evidence:** `INVENTORY` is a hardcoded list. The test proves each listed marker appears in the doc and the app, but never enumerates the actual toolbar buttons/cell actions/export items/error rows or asserts that the documented set equals the source set. A temporary app adding `<button class="btn" id="btnUndocumented">New Control</button>` passed S6-17 **4/4** (mutant e). A new control added without a doc row and without an `INVENTORY` entry would not fail any assertion. The record/cycle log claim the scan "covers every toolbar button ... and a documented inventory table matches the source"; the test enforces only the listed subset.
- **Impact:** the inventory can silently lag the app, and an undocumented control (potentially unnamed or unfocusable) can ship without failing S6-17. The current app's visible controls happen to be in the list, so this is a guard-depth issue, not a current regression.
- **Recommendation:** enumerate the live control set at runtime (header buttons, quick-add buttons, tabs/closes, cell run/lang/actions, export items, palette options, error-row buttons, status toggle) and assert set equality with the documented inventory; alternative: derive the expected list from the section 8.1 table. Keep the hardcoded list as a secondary check.

### QA-P5D-03 - Low - Several documented controls are not checked for name/role/keyboard reachability; the record overstates coverage

- **Evidence:** `.cell-run-btn` and `.cell-lang-select` are only focused/`toBeFocused()`, not checked for a non-empty name or role. A temporary app with an empty, unlabeled run button passed S6-17 **4/4** (mutant f). `#commandPaletteModal`, `#varInspectorDrawer`, `#errorLogDrawer` and `#cmdPaletteList` are not role/label-checked in S6-17 (some are covered by P5-A, but not by the S6-17 inventory). `#fileInput` is in `INVENTORY` but is not in the runtime static set; it is `display:none` (line 1300), so the record's statement that every documented static control is "present, visible ... and can take focus" is broader than the test. The name helper accepts a placeholder as the name: removing `#pkgInstallInput`'s `aria-label` (placeholder remains) passed **4/4** (mutant i), although section 8.1 says the name source is `aria-label`. `focus()` proves programmatic focus, not a Tab stop: adding `tabindex="-1"` to `#btnNewNotebook` passed **4/4** (mutant j), and the scan only rejects positive tabindex.
- **Impact:** an accessible-name, role or tab-order regression on these documented controls can pass S6-17. P5-A S6-01/S6-07 covers some of the set (not `.cell-run-btn`'s name), and the current app is correct, so this is a test-strength/documentation overstatement rather than a current defect.
- **Recommendation:** assert name and role for run/lang and the palette/drawer containers; include an explicit hidden-control check for `#fileInput`; reject placeholder-only names where the doc claims `aria-label`; and assert a real Tab stop (or at least `tabindex >= 0`) for documented keyboard controls. Tighten the record/cycle-log wording to the assertions actually made.

### QA-P5D-04 - Low - The section 8.2 browser-storage row cites the wrong Phase 4 rows

- **Evidence:** Trust model line 429 cites "Phase 1 N1-10, FAIL-9; Phase 4 S5-17...S5-22" for browser storage. Phase 4 S5-17...S5-22 are the **Studio Bus** rows in `tests/phase4-d-studio-bus.spec.js` (outbound v2 shape, ack-gated status, at-most-once, retry, restart/expiry, v1 compatibility), not storage quota/denial. The Phase 1 citations are correct; the Phase 4 citation is unrelated. S6-18 only checks the section heading and surface names, so the wrong citation passes.
- **Impact:** a reader could believe the storage denial path is re-tested in Phase 4 when it is not. This is documentation accuracy, not a behavior claim; Phase 1 N1-10/FAIL-9 do cover the quota/denial contract.
- **Recommendation:** cite the actual storage/quota evidence (Phase 1 N1-10, FAIL-9; any Phase 4 persistence row if one exists) and have S6-18 pin the evidence column or at least reject the known-unrelated row numbers.

### QA-P5D-05 - Low - The "no new permission" guard is a substring denylist, not a permission-surface allowlist

- **Evidence:** S6-18 rejects `navigator.permissions`, `requestPermission(`, `navigator.geolocation`, `getUserMedia`, `getDisplayMedia`, `navigator.storage.persist` and `showDirectoryPicker`. It does not reject `new Notification(...)`, `navigator.mediaDevices`, `navigator.share`, `navigator.usb`, `navigator.serial`, `navigator.bluetooth`, `navigator.hid`, `navigator.wakeLock`, `navigator.credentials` or `clipboard.read/readText`. A temporary app adding `function p5dNotify(){ return new Notification('p5d'); }` passed S6-18 **4/4** (mutant g). There is no current false positive (the app contains none of the forbidden strings), and `requestPermission(` is broad enough that a future comment could trip it.
- **Impact:** a new permission-gated API could be added without failing S6-18, although section 8.2 says the source contains no call to the "not requested" surfaces. The current app is clean, so this is a future-regression gap.
- **Recommendation:** enumerate the only permitted surfaces (clipboard writeText, open/save file pickers, blob/anchor downloads, localStorage) and assert no other `navigator.*`/permission API is used; keep the denylist as a secondary check.

### QA-P5D-06 - Informational - S6-18's runtime proof does not assert the log row or the writeText payload

- **Evidence:** S6-18 asserts the toast, one `writeText` call, `errorCount > 0` and no page/console error. It does not capture the argument passed to `writeText`, does not assert the error-log row text/type, and does not install an explicit `unhandledrejection` counter (it relies on `pageerror` plus the fact that the catch path shows the toast). Phase 4 S5-24a/c covers the exact payload and success-after-resolve, and S5-24b covers the missing-API message, so the suite as a whole is covered.
- **Impact:** within S6-18 alone, `errorCount > 0` could in principle be a different error and a wrong payload would pass; the app's source and Phase 4 coverage mitigate this.
- **Recommendation:** capture the writeText argument in the double and compare it to the cell text; assert the log row contains `Copy failed`; optionally count `unhandledrejection` events.

### QA-P5D-07 - Informational - S6-20's DOM/global negative is partial

- **Evidence:** S6-20 checks `.mermaid` and `.katex` inside `.markdown-rendered-view`, the app-source regex `/mermaid|mathjax|katex/i`, the console text filter and `errorCount === 0`. It does not check `mjx-container`/`.MathJax` DOM, `window.mermaid`/`window.MathJax`, or network requests. A temporary app appending a `.mjx-container` span to the Markdown render passed S6-20 **4/4** (mutant h). The source regex would also fail on a future comment mentioning Mermaid/MathJax.
- **Impact:** a MathJax-shaped DOM artifact or a differently named MathJax asset could pass; the current app loads neither and the decision text is accurate, so this is a guard-depth issue.
- **Recommendation:** add `mjx-container`, `.MathJax` and global checks; optionally track requests for the known Mermaid/MathJax CDN paths; keep the source negative as a secondary check.

---

## 7. Evidence-honesty assessment

The submitted counts that this review reproduced are accurate:

- P5-D **12/12**; Phase 4F static guards **6/6**; rollback **2/2**; stability **60/60** (41.7 s); `--list` **750 tests in 22 files**; inline syntax **208,160 chars**; spec parse and `git diff --check` clean; app identity **blob `84342be6...` / SHA-256 `7220600B...` / 256,613 bytes / 6,373 CRLF / 6,374 lines**.
- The optional full matrix: **750/750 passed** at `--workers=2` (14.6 min), including rollback 2/2. The 14.6-minute duration is normal variance from the coder's 14.0 minutes; the pass count matches. No timeout or CDN-noise result is counted as a pass.
- The coder's statement that the P5-C-final control is the candidate itself (and therefore passes by construction) is **honest**. No separate behavioral control is claimed, and the mutants are correctly presented as the non-vacuity evidence. The caveat is that the mutants cover one assertion per row; the survivors above show the row's full claim is not mutation-tested.
- The record's §4.4/cycle-log wording that "every documented static control is present, visible, named, roled and focusable" is **broader than the test**: `#fileInput` is hidden and not scanned, the status/live elements are intentionally not focus targets, and `.cell-run-btn`/`.cell-lang-select` are only focus-tested. The trust model's own sentence is more careful ("every visible static control ..."; status/live "not focus targets").
- The section 8.2 storage evidence citation is wrong (QA-P5D-04), and the section 8.1 palette row is wrong (QA-P5D-01). These are documentation accuracy defects, not fabricated evidence or false counts.
- No screenshot, source hash, patch statistic or test status is fabricated. The app is unchanged; no app or test behavior was modified by this review.

---

## 8. Residual risks and limitations

- **DOM/Playwright subset, not an accessibility-tree/AT audit.** The name/role checks are a simplified derivation, not the ARIA accessible-name algorithm; screen-reader behavior, real Tab order and AT announcements are outside this row. P5-A covers a tested subset and is not a full WCAG conformance claim.
- **Labeled API doubles, not real permission prompts.** The clipboard denial is a test double; real OS/browser permission prompts, real picker denial and real network denial remain outside the matrix (Phase 1/4 cover their own labeled doubles).
- **No real Mermaid/MathJax parity.** The decision is "not implemented"; a future feature needs separate approval, a pinned dependency and its own trust analysis. S6-20 proves the current fence is code and no Mermaid/MathJax path is present, not that a future integration is safe.
- **Inventory is point-in-time.** A new control requires a deliberate `INVENTORY`/trust-model update; S6-17 does not derive the list from the DOM (QA-P5D-02).
- **Browser/origin scope.** Chromium + Firefox on `file://` and loopback HTTP; WebKit, real OS pickers, real Pyodide/matplotlib/sql.js and true CDN-denied operation remain outside the matrix.
- **No app defect claimed.** The current app satisfies S6-17/S6-18/S6-20 behavior; the findings are test-strength, guard-depth and documentation-accuracy issues.

---

## 9. Gate G5 status

**Gate G5: NOT DECLARED.** This report reviews only P5-D. The Phase 5 record and cycle log correctly leave G5 to the independent auditor. The auditor decides G5 on independently reproduced evidence; nothing in this report declares it.

---

## 10. Verdict and attestation

**P5-D QA/QC verdict: PASS WITH FINDINGS.** S6-18 and S6-20 are substantively exercised and non-vacuous; S6-17's runtime scan covers the current visible control set and catches the required mutants, but its doc match is marker-only and one-directional, one documented row is wrong, and several documented controls are only focus-tested. All submitted evidence counts reproduced here are accurate, the app is byte-identical to P5-C, and the coder's "candidate is the control" statement is honest. QA-P5D-01 is Medium; QA-P5D-02..05 are Low; QA-P5D-06/07 are Informational. None is a current application defect or a false Gate G5 claim.

Attestation:

- App blob `84342be6...`, SHA-256 `7220600B...`, 256,613 bytes, 6,373 CRLF, 6,374 lines; no app diff from `847d743`.
- P5-D **12/12**; Phase 4F **6/6**; rollback **2/2**; stability **60/60**; full matrix **750/750** at `--workers=2` (14.6 min); `--list` **750 tests in 22 files**; inline syntax **208,160 chars**; spec parse and `git diff --check` clean.
- Required mutants a-d caught 4/4 each; survivors e-j are reported as findings; the theme-label probe is explained as a legitimate dynamic-label pass. The temp mutants were removed.
- No application, test, workflow, plan, record, trust-model or prior audit file was modified by this review. Every temporary mutant is outside the repository and removed; the working tree is clean.
- I did not weaken, skip, delete or relax any test. No test was added or changed by this review; the only repository change is this report.
- Gate G5 is not declared by this report.

---

## Addendum (2026-12-05): QA-P5D-01..07 closure on `51990eb`

**Remediation reviewed:** HEAD **`51990eb0dc249eeb93127d45e8d6fe5755fcde20`** ("P5-D QA remediation: dialog row, reverse inventory, tab-stop proofs, permission allowlist and Mermaid globals"), parent **`4c90db73746a5c8dc42ace32129a448420b65629`** (this report), base `a1a297e`. Branch `wp/phase1`; the working tree was clean before and after every run. The commit touches four files (`tests/phase5-d-inventory-permissions.spec.js`, trust model §8.1/§8.2, implementation record §4.3/§4.4/§4.7, cycle log) and **does not change the shipped app**: `git diff 4c90db7..51990eb -- scripts/notebook-studio.html` is empty; blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256 `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes, 6,373 CRLF, 6,374 lines. The plan, workflow, rollback fixture and prior audit reports are unchanged.

**Final P5-D verdict after remediation: PASS WITH FINDINGS.** The requested remediation is implemented and every required closure mutant is caught 4/4. Six findings are CLOSED. QA-P5D-03 is **PARTIALLY CLOSED**: the run/lang, drawer, palette, file-input and Tab-stop defects are fixed, but the original finding's placeholder-only name-source sub-item is still green (removing `#pkgInstallInput`'s `aria-label` leaves the placeholder and S6-17 passes 4/4). Two non-blocking guard-depth residuals are also recorded (QA-P5D-02 custom `div role=button` controls; QA-P5D-05 `new window.Notification`/bracket `navigator['share']` access). No current app defect; the app is unchanged.

**Gate G5 remains NOT DECLARED.**

### A.1 Finding status

| Finding | Severity | Status | Closure evidence |
| --- | --- | --- | --- |
| QA-P5D-01 - §8.1 palette row wrong | Medium | **CLOSED** | §8.1 now has separate `#commandPaletteModal` (presentation) and `.cmd-palette` (`role=dialog`, `aria-modal=true`, `aria-labelledby=cmdPaletteLabel`) rows plus `#cmdPaletteLabel` and `#cmdPaletteList` (listbox, `aria-label=Commands`). S6-17 asserts each exact attribute and the non-empty label. Temp app changing the overlay to `role=dialog` → **4/4 failed**; changing the inner `aria-labelledby` → **4/4 failed**. |
| QA-P5D-02 - inventory one-directional | Low | **CLOSED** | S6-17 now extracts every static `button/input/select/textarea` id from the pre-`<script>` markup (20 current ids) and requires each in the documented id set. Adding `#btnUndocumented` → **4/4 failed**. Residual: a new custom `<div role="button" id=...>` is not in the four-tag extraction (probed; see A.3). |
| QA-P5D-03 - uncovered names/roles and focus-vs-Tab | Low | **PARTIALLY CLOSED** | Run/lang now name/role/`tabIndex>=0`; drawer regions, palette containers and hidden `#fileInput` are asserted; static controls require `tabIndex>=0`. `tabindex="-1"` → **4/4 failed**; nameless run button → **4/4 failed**. **Open sub-item:** removing `#pkgInstallInput`'s `aria-label` (placeholder remains) still passes **4/4**; section 8.1 says the name source is `aria-label`, so the documented name source is unverified. |
| QA-P5D-04 - storage evidence citation | Low | **CLOSED** | §8.2 now cites only Phase 1 N1-10 (quota) and FAIL-9 (recovery-key write denied); the unrelated Studio Bus `S5-17…S5-22` citation is gone. |
| QA-P5D-05 - substring permission guard | Low | **CLOSED** | S6-18 now rejects `new Notification`, `Notification.requestPermission`, Permissions API, geolocation, media devices, `getUserMedia`, `getDisplayMedia`, share, persistent/estimated storage, USB/serial/Bluetooth/HID/wake lock/credentials, directory picker and clipboard read; it also requires the only dotted `navigator.*` surface to be `clipboard`. `new Notification` → **4/4 failed**; `navigator.share` → **4/4 failed**. Residual: `new window.Notification(...)` and `navigator['share']` are not matched (probed; see A.3). |
| QA-P5D-06 - clipboard payload/log row | Informational | **CLOSED** | S6-18 captures the denied `writeText` argument and requires it to equal the first cell's source; it opens the error log and requires a `Copy failed` row. A wrong payload → **4/4 failed**; a changed log-row message (toast unchanged) → **4/4 failed**. |
| QA-P5D-07 - Mermaid/MathJax DOM/globals | Informational | **CLOSED** | S6-20 now also requires no `.mjx-container`, no `window.mermaid`/`window.MathJax`/`window.katex`, and no Mermaid/MathJax/Katex request URL. Adding `.mjx-container` after `innerHTML` → **4/4 failed**. |

### A.2 Independently reproduced evidence

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: 208,160 chars** |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (13.1 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (728 ms) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (5.2 s) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --repeat-each=5 --workers=4` | **60/60 passed** (42.6 s) |
| `npx playwright test --workers=2` (full matrix) | **750/750 passed** (14.0 min), including rollback 2/2 |
| `npx playwright test --list` | **750 tests in 22 files** |
| `node --check tests/phase5-d-inventory-permissions.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity | blob `84342be6...` / SHA-256 `7220600B...` / 256,613 bytes / 6,373 CRLF / 6,374 lines (unchanged) |
| Working tree | clean before this addendum |

The full-matrix run passed cleanly at `--workers=2`; the coder's earlier 748/750 Firefox `fonts.gstatic.com` CORS console failure did not recur and is not counted as a pass here.

### A.3 Closure mutants (temp copies, `NB_APP_PATH`, removed after use)

| Mutation | Row | Observed |
| --- | --- | --- |
| Overlay `#commandPaletteModal` role presentation → dialog | S6-17 | **4/4 failed** (`toHaveAttribute` role) |
| Inner `.cmd-palette` `aria-labelledby` changed | S6-17 | **4/4 failed** (`toHaveAttribute` aria-labelledby) |
| Added static `#btnUndocumented` button | S6-17 | **4/4 failed** (static-id subset assertion) |
| `tabindex="-1"` on `#btnNewNotebook` | S6-17 | **4/4 failed** (`tabIndex >= 0`) |
| Nameless run button (label and text removed) | S6-17 | **4/4 failed** (name non-empty) |
| `new Notification(...)` in a function | S6-18 | **4/4 failed** (forbidden pattern) |
| `navigator.share(...)` in a function | S6-18 | **4/4 failed** (forbidden pattern) |
| `.mjx-container` span appended to Markdown render | S6-20 | **4/4 failed** (`.mjx-container` count) |
| Wrong `writeText` payload (`p5d-wrong-payload`) | S6-18 | **4/4 failed** (payload equality) |
| Changed error-log message only (toast still `Copy failed`) | S6-18 | **4/4 failed** (`toContainText('Copy failed')`) |
| `#pkgInstallInput` `aria-label` removed (placeholder remains) | S6-17 | **4/4 passed** — **SURVIVOR** (QA-P5D-03 open sub-item) |
| `new window.Notification(...)` in a function | S6-18 | **4/4 passed** — residual (QA-P5D-05) |
| `navigator['share'](...)` in a function | S6-18 | **4/4 passed** — residual (QA-P5D-05) |
| Added `<div role="button" id="btnUndocDiv">` | S6-17 | **4/4 passed** — residual (QA-P5D-02) |

### A.4 Residual risks and limitations

- **QA-P5D-03 placeholder-only name source (open).** `READ_CONTROL` still treats `placeholder` as a name for inputs/selects, and the new S6-17 checks do not assert the documented `aria-label` source for `#pkgInstallInput`. Removing that attribute leaves a placeholder-derived name and the row passes 4/4. The app is still accessible (placeholder is a fallback name), but the §8.1 “name source” column is not enforced. The record's “All findings were addressed” is therefore slightly broader than the test.
- **QA-P5D-02 custom-control scope.** The reverse inventory covers static `button/input/select/textarea` ids; a new custom `<div role="button" id=...>` is not extracted and passes 4/4. The existing status toggle is explicitly in the runtime static set, so this is a residual edge rather than a current regression.
- **QA-P5D-05 dotted-access scope.** The positive allowlist only inspects `navigator.<letters>` and the denylist uses dotted/constructor patterns. `new window.Notification(...)` and `navigator['share']` pass 4/4. The specified `new Notification` and `navigator.share` mutants fail, so the finding is closed for the requested standard, but the permission-surface allowlist is not exhaustive.
- **QA-P5D-04 scope.** The §8.2 storage row is now accurate; storage denial remains Phase 1 evidence (labelled quota/recovery-key doubles), not a re-run in Phase 5.
- **Scope unchanged.** Chromium + Firefox on `file://` and loopback HTTP; no real OS permission prompts, AT/screen-reader audit, WebKit, or true CDN-denied operation. The Mermaid decision remains “not implemented / separate approval.”

### A.5 Final attestation

- App unchanged at blob `84342be6...`, SHA-256 `7220600B...`, 256,613 bytes, 6,373 CRLF, 6,374 lines; no app diff from `4c90db7` or `a1a297e`.
- P5-D **12/12**; Phase 4F **6/6**; rollback **2/2**; stability **60/60**; full matrix **750/750** at `--workers=2` (14.0 min); `--list` **750 tests in 22 files**; inline **208,160 chars**; spec parse and `git diff --check` clean.
- The required closure mutants above fail 4/4 at the intended assertion; the surviving probes are reported in A.3/A.4, not counted as passes.
- No application, test, workflow, plan, record, trust model or prior audit file was modified by this review; only this addendum is added to the QA report. The working tree is clean after the temp files are removed.
- I did not weaken, skip, delete or relax any test.
- Gate G5 is not declared by this report.

---

*Closure review authored by independent QA/QC on 2026-12-05; not the coder and not the Phase 5 auditor.*

---

## Addendum (2026-12-05): QA-P5D-02/03/05 residual closure on `3546c4c`

**Remediation reviewed:** HEAD **`3546c4c14119383edef0bd705131bac0c3564da2`** ("P5-D QA closure: installer label, role=button inventory and bracket/window permission guards"), parent **`05a78a0d263053260f1112b76a9ed01eb102fddd`** (this report's first closure addendum), base `51990eb`. Branch `wp/phase1`; the working tree was clean before and after every run. The commit touches three files (`tests/phase5-d-inventory-permissions.spec.js`, implementation record §4.8, cycle log) and **does not change the shipped app**: `git diff 05a78a0..3546c4c -- scripts/notebook-studio.html` is empty; blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256 `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes, 6,373 CRLF, 6,374 lines. The plan, trust model, workflow, rollback fixture and prior audit reports are unchanged in this commit.

**Final P5-D verdict after residual closure: PASS.** All QA-P5D-01..07 findings and the three residuals from the previous closure addendum are **CLOSED**, each with a reproducing mutant that fails 4/4. The app is unchanged and all submitted evidence counts are independently reproduced.

**Gate G5 remains NOT DECLARED.**

### A.1 Residual status

| Residual | Status | Evidence |
| --- | --- | --- |
| QA-P5D-03 - `#pkgInstallInput` name source | **CLOSED** | S6-17 now asserts the input has a non-empty `aria-label` (the documented source, not just the placeholder fallback). Removing `aria-label` while leaving the placeholder → **4/4 failed** (`toBeGreaterThan(0)` on the attribute). |
| QA-P5D-02 - custom `role="button"` control | **CLOSED** | The reverse inventory now scans the pre-`<script>` markup for `role="button"` tags with an id and requires each in the documented id set (the existing `#statusErrorIndicator` satisfies it). Adding `<div role="button" tabindex="0" id="btnUndocumented2">` → **4/4 failed** (`documentedIds.has(id)`). |
| QA-P5D-05 - window/bracket permission access | **CLOSED** | The guard now rejects `new window.Notification`, any `window.Notification`, and bracket `navigator['share'|'permissions'|'geolocation'|'mediaDevices'|'usb'|'serial'|'bluetooth'|'hid'|'wakeLock'|'credentials'|'clipboard'|'storage']` access. The combined `navigator['share']` + `new window.Notification` mutant → **4/4 failed**; the existing `new Notification` and `navigator.share` mutants still fail **4/4**. |

With these closures, the final status of the original findings is: **QA-P5D-01 CLOSED, QA-P5D-02 CLOSED, QA-P5D-03 CLOSED, QA-P5D-04 CLOSED, QA-P5D-05 CLOSED, QA-P5D-06 CLOSED, QA-P5D-07 CLOSED.**

### A.2 Independently reproduced evidence

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: 208,160 chars** |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (13.4 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (824 ms) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (5.4 s) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --repeat-each=5 --workers=4` | **60/60 passed** (49.4 s) |
| `npx playwright test --workers=2` (full matrix) | **750/750 passed** (14.5 min), including rollback 2/2 |
| `npx playwright test --list` | **750 tests in 22 files** |
| `node --check tests/phase5-d-inventory-permissions.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity | blob `84342be6...` / SHA-256 `7220600B...` / 256,613 bytes / 6,373 CRLF / 6,374 lines (unchanged) |
| Working tree | clean before this addendum |

The full-matrix run passed cleanly at `--workers=2`; no timeout or `fonts.gstatic.com` CORS noise occurred. The 14.5-minute duration versus the coder's 14.1 minutes is normal variance; the pass count is exact.

### A.3 Residual-closure mutants (temp copies, `NB_APP_PATH`, removed after use)

| Mutation | Row | Observed |
| --- | --- | --- |
| `#pkgInstallInput` `aria-label` removed (placeholder remains) | S6-17 | **4/4 failed** (`aria-label` non-empty assertion) |
| Added `<div role="button" id="btnUndocumented2">` | S6-17 | **4/4 failed** (role=button id must be documented) |
| `navigator['share']` + `new window.Notification` | S6-18 | **4/4 failed** (forbidden pattern) |
| `new Notification(...)` (existing required mutant) | S6-18 | **4/4 failed** (forbidden pattern) |
| `navigator.share(...)` (existing required mutant) | S6-18 | **4/4 failed** (forbidden pattern) |

### A.4 Residual limitations (non-blocking)

- The `role="button"` extraction matches the exact double-quoted attribute in static pre-`<script>` markup; a single-quoted/multi-token role or a role set dynamically in script is outside the static extractor. Dynamic groups (tabs, cell actions, export items, palette options, error rows) are asserted separately at runtime.
- The bracket-permission regex enumerates the named property keys; a computed/variable key (`navigator[prop]`) or backtick quoting is not matched. The dotted positive allowlist remains `clipboard` only.
- Chromium + Firefox on `file://` and loopback HTTP; no real OS permission prompts, AT/screen-reader audit, WebKit or true CDN-denied operation. The Mermaid decision remains “not implemented / separate approval.”

### A.5 Final attestation

- App unchanged at blob `84342be6...`, SHA-256 `7220600B...`, 256,613 bytes, 6,373 CRLF, 6,374 lines; no app diff from `05a78a0` or `51990eb`.
- P5-D **12/12**; Phase 4F **6/6**; rollback **2/2**; stability **60/60**; full matrix **750/750** at `--workers=2` (14.5 min); `--list` **750 tests in 22 files**; inline **208,160 chars**; spec parse and `git diff --check` clean.
- The three residual mutants and the two existing permission mutants fail 4/4 at the intended assertion; no surviving probe is counted as a pass.
- All QA-P5D-01..07 findings and the three closure residuals are CLOSED.
- No application, test, workflow, plan, record, trust model or prior audit file was modified by this review; only this addendum is added to the QA report. The working tree is clean after the temp files are removed.
- I did not weaken, skip, delete or relax any test.
- Gate G5 is not declared by this report.

---

*Final closure review authored by independent QA/QC on 2026-12-05; not the coder and not the Phase 5 auditor.*

---

## Addendum (2026-12-05): AUD-P5D-01..04 auditor-remediation closure on `c1c276e`

**Remediation reviewed:** HEAD **`c1c276ec4bc7a821cf5a6eee224289a7bc15514d`** ("P5-D auditor remediation: dynamic tab stops, interactive-role inventory and bracket guard"), parent **`639cc06956f784feccec1b43321bebeb4723ab38`** (the independent auditor decision), base `f233590` (this report's final closure addendum). Branch `wp/phase1`; the working tree was clean before and after every run. The commit touches four files (`tests/phase5-d-inventory-permissions.spec.js`, trust model §8.1, implementation record §4.3/§4.4/§4.9, cycle log) and **does not change the shipped app**: `git diff 639cc06..c1c276e -- scripts/notebook-studio.html` is empty; blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256 `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes, 6,373 CRLF, 6,374 lines.

**Final P5-D verdict after auditor remediation: PASS WITH FINDINGS.** The four required auditor mutants are caught 4/4, and AUD-P5D-01, AUD-P5D-03 and AUD-P5D-04 are CLOSED for the specified scope. **AUD-P5D-02 is PARTIALLY CLOSED:** explicit interactive roles are now inventoried, but a plain `<a id=...>` with an implicit `link` role is still not extracted (the auditor's own `<a id=…>` example); an `<a id>` mutant passes 4/4. Non-blocking residuals remain for `.tab-close` tab index and computed `window[k]` access. No current app defect; the app is unchanged.

**Gate G5 remains NOT DECLARED.**

### A.1 AUD finding status

| Finding | Severity | Status | Closure evidence |
| --- | --- | --- | --- |
| AUD-P5D-01 - dynamic Tab stops | Low | **CLOSED** | S6-17 now asserts `tabIndex >= 0` on cell actions, export menu items, drawer buttons and error-row buttons; an export item `tabindex="-1"` → **4/4 failed**. The trust/record wording is scoped to controls in the Tab order and names roving tabs/listbox options as exceptions. Residual (non-blocking): `.tab-close` is name/focus checked but not tabIndex-asserted; a tab-close `tabindex="-1"` passes 4/4. |
| AUD-P5D-02 - reverse inventory scope | Low | **PARTIALLY CLOSED** | The inventory now covers explicit interactive roles (`button`, `menuitem`, `tab`, `option`, `combobox`, `textbox`, `checkbox`, `radio`, `switch`, `link`) and documents the four export item ids; an added `<div role="menuitem" id="menuUndocumented">` → **4/4 failed**. **Open sub-item:** a plain `<a id="linkUndocumented" href="#">` has an implicit `link` role and no explicit `role` attribute, so neither the four-tag extraction nor the explicit-role scan catches it; it passes **4/4**. The auditor's evidence explicitly named `<a id=…>`. |
| AUD-P5D-03 - unasserted inventory items | Informational | **CLOSED** | S6-17 asserts `#tabsList` `aria-label="Notebooks"` and `#statusErrorText` `role=status`/`aria-live="polite"`; `#statusErrorText` is in §8.1 and the inventory. Removing the tablist label → **4/4 failed**. |
| AUD-P5D-04 - window/bracket access | Informational | **CLOSED** | S6-18 rejects any bracket `navigator[...]` access and literal bracket `window['Notification']`; the harmless `void window['Notification']; void navigator['share'];` mutant → **4/4 failed** without a call or boot timeout. Residual (non-blocking): computed `window[k]`/`globalThis[...]`/optional-chaining shapes are not matched; a `window[k]` probe passes 4/4. |

The original QA-P5D-01..07 findings remain CLOSED. The auditor's four findings are closed except the implicit-link sub-item of AUD-P5D-02.

### A.2 Independently reproduced evidence

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: 208,160 chars** |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (13.2 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (670 ms) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (5.3 s) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --repeat-each=5 --workers=4` | **60/60 passed** (42.0 s) |
| `npx playwright test --workers=2` (full matrix) | **750/750 passed** (14.2 min), including rollback 2/2 |
| `npx playwright test --list` | **750 tests in 22 files** |
| `node --check tests/phase5-d-inventory-permissions.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity | blob `84342be6...` / SHA-256 `7220600B...` / 256,613 bytes / 6,373 CRLF / 6,374 lines (unchanged) |
| Working tree | clean before this addendum |

The full-matrix run passed cleanly at `--workers=2`; no timeout or `fonts.gstatic.com` CORS noise occurred. The 14.2-minute duration versus the coder's 14.8 minutes is normal variance; the pass count is exact.

### A.3 Auditor-remediation mutants (temp copies, `NB_APP_PATH`, removed after use)

| Mutation | Row | Observed |
| --- | --- | --- |
| `#exportHtml` `tabindex="0"` → `"-1"` | S6-17 | **4/4 failed** (dynamic export item `tabIndex >= 0`) |
| Added static `<div role="menuitem" id="menuUndocumented">` | S6-17 | **4/4 failed** (interactive-role id must be documented) |
| Removed `#tabsList` `aria-label="Notebooks"` | S6-17 | **4/4 failed** (`toHaveAttribute` aria-label) |
| Harmless `void window['Notification']; void navigator['share'];` | S6-18 | **4/4 failed** (`not.toMatch` forbidden bracket pattern; no call, no boot timeout) |
| Added static `<a id="linkUndocumented" href="#">` | S6-17 | **4/4 passed** — **SURVIVOR** (AUD-P5D-02 implicit-link sub-item) |
| `.tab-close` template `tabindex="-1"` | S6-17 | **4/4 passed** — residual (AUD-P5D-01 tab-close Tab stop) |
| Computed `const k='Notification'; window[k]` (no call) | S6-18 | **4/4 passed** — residual (AUD-P5D-04 computed window key) |

### A.4 Residual limitations

- **AUD-P5D-02 implicit interactive tags (open; the reason for PASS WITH FINDINGS).** The reverse inventory combines static `button/input/select/textarea` ids with explicit interactive `role="..."` ids. A plain `<a id=...>` (implicit link role) or similar implicit interactive tag is not extracted; the auditor's `<a id=…>` example still passes 4/4. The current app has no static anchor control.
- **AUD-P5D-01 `.tab-close` Tab stop.** The four listed dynamic groups are now tab-stop checked; `.tab-close` is checked for tag/name/focus but not `tabIndex`. A `tabindex="-1"` on a tab-close passes 4/4. The doc treats tab close as a button with Tab/Enter, so this is a document/coverage residual.
- **AUD-P5D-04 computed window key.** The guard rejects any bracket `navigator[...]` and literal bracket `window['Notification']`, but not computed `window[k]`, `globalThis[...]` or optional-chaining forms. The auditor's literal `window['Notification']` and computed `navigator[k]` shapes are caught.
- **Scope unchanged.** Chromium + Firefox on `file://` and loopback HTTP; no real OS permission prompts, AT/screen-reader audit, WebKit or true CDN-denied operation. The Mermaid decision remains “not implemented / separate approval.”

### A.5 Final attestation

- App unchanged at blob `84342be6...`, SHA-256 `7220600B...`, 256,613 bytes, 6,373 CRLF, 6,374 lines; no app diff from `639cc06` or `f233590`.
- P5-D **12/12**; Phase 4F **6/6**; rollback **2/2**; stability **60/60**; full matrix **750/750** at `--workers=2` (14.2 min); `--list` **750 tests in 22 files**; inline **208,160 chars**; spec parse and `git diff --check` clean.
- The four required auditor mutants fail 4/4 at the intended assertion; the surviving probes are reported above, not counted as passes.
- AUD-P5D-01, AUD-P5D-03 and AUD-P5D-04 are CLOSED; AUD-P5D-02 is PARTIALLY CLOSED for the implicit-link sub-item. The original QA-P5D-01..07 findings remain CLOSED.
- No application, test, workflow, plan, record, trust model or prior audit file was modified by this review; only this addendum is added to the QA report. The working tree is clean after the temp files are removed.
- I did not weaken, skip, delete or relax any test.
- Gate G5 is not declared by this report.

---

*Auditor-remediation closure review authored by independent QA/QC on 2026-12-05; not the coder and not the Phase 5 auditor.*

---

## Addendum (2026-12-05): P5-D final residual closure on `46a8310`

**Remediation reviewed:** HEAD **`46a8310`** ("P5-D QA closure: implicit roles, tab-close tab stop and computed permission guards"), parent **`4fc37fb`** (this report's auditor-remediation closure addendum), base `c1c276e`. Branch `wp/phase1`; the working tree was clean before and after every run. The commit touches three files (`tests/phase5-d-inventory-permissions.spec.js`, implementation record §4.9/§4.10, cycle log) and **does not change the shipped app**: `git diff 4fc37fb..46a8310 -- scripts/notebook-studio.html` is empty; blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256 `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes, 6,373 CRLF, 6,374 lines.

**Final P5-D verdict after residual closure: PASS.** The three residuals left open by the auditor-remediation closure addendum are **CLOSED**, each with a reproducing mutant that fails 4/4. All AUD-P5D-01..04 findings are CLOSED, and the original QA-P5D-01..07 findings remain CLOSED. The app is unchanged and all submitted evidence counts are independently reproduced.

**Gate G5 remains NOT DECLARED.**

### A.1 Residual status

| Residual | Status | Evidence |
| --- | --- | --- |
| AUD-P5D-02 - implicit interactive tags | **CLOSED** | The reverse inventory now derives implicit roles (`a[href]` → link, `summary` → button, form controls) in addition to explicit roles. An added `<a id="linkUndocumented" href="#">x</a>` → **4/4 failed** (`documentedIds.has(id)`). |
| AUD-P5D-01 - `.tab-close` Tab stop | **CLOSED** | The generated `.tab-close` buttons now require `tabIndex >= 0`. Adding `tabindex="-1"` to the tab-close template → **4/4 failed** (`toBeGreaterThanOrEqual(0)`). |
| AUD-P5D-04 - computed/optional global access | **CLOSED** | The guard rejects any bracket `window[...]`/`navigator[...]`/`globalThis[...]` and optional-chaining `window?.`/`navigator?.`/`globalThis?.`. Harmless `var k='Notification'; void window[k];` → **4/4 failed**; harmless `void navigator?.share;` → **4/4 failed**. Neither mutant calls the API; both reached the static assertion, not a boot timeout. |

With these closures, the final status of the auditor findings is: **AUD-P5D-01 CLOSED, AUD-P5D-02 CLOSED, AUD-P5D-03 CLOSED, AUD-P5D-04 CLOSED.** QA-P5D-01..07 remain CLOSED.

### A.2 Independently reproduced evidence

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: 208,160 chars** |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (12.6 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (704 ms) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (5.2 s) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --repeat-each=5 --workers=4` | **60/60 passed** (44.6 s) |
| `npx playwright test --workers=2` (full matrix) | **750/750 passed** (14.5 min), including rollback 2/2 |
| `npx playwright test --list` | **750 tests in 22 files** |
| `node --check tests/phase5-d-inventory-permissions.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity | blob `84342be6...` / SHA-256 `7220600B...` / 256,613 bytes / 6,373 CRLF / 6,374 lines (unchanged) |
| Working tree | clean before this addendum |

The full-matrix run passed cleanly at `--workers=2`; no timeout or `fonts.gstatic.com` CORS noise occurred. The 14.5-minute duration versus the coder's 13.6 minutes is normal variance; the pass count is exact.

### A.3 Residual-closure mutants (temp copies, `NB_APP_PATH`, removed after use)

| Mutation | Row | Observed |
| --- | --- | --- |
| Added static `<a id="linkUndocumented" href="#">x</a>` | S6-17 | **4/4 failed** (implicit link id must be documented) |
| Generated tab-close `tabindex="-1"` | S6-17 | **4/4 failed** (tab-close `tabIndex >= 0`) |
| Harmless `var k='Notification'; void window[k];` | S6-18 | **4/4 failed** (bracket `window[...]` forbidden; no call, no boot timeout) |
| Harmless `void navigator?.share;` | S6-18 | **4/4 failed** (optional `navigator?.` forbidden; no call, no boot timeout) |

### A.4 Residual limitations (non-blocking)

- The role extractor matches exact double-quoted, single-word `role="..."` values; a single-quoted or multi-token role attribute is not matched. The implicit tag derivation covers `a[href]`, `summary`, `button`, `select`, `textarea` and form `input` types.
- The permission guard rejects bracket and optional access on `window`/`navigator`/`globalThis`, but a dotted `globalThis.Notification`, `self[...]`, or a string-computed property not routed through those globals is not matched. The current source uses only `navigator.clipboard`.
- Chromium + Firefox on `file://` and loopback HTTP; no real OS permission prompts, AT/screen-reader audit, WebKit or true CDN-denied operation. The Mermaid decision remains “not implemented / separate approval.”

### A.5 Final attestation

- App unchanged at blob `84342be6...`, SHA-256 `7220600B...`, 256,613 bytes, 6,373 CRLF, 6,374 lines; no app diff from `4fc37fb` or `c1c276e`.
- P5-D **12/12**; Phase 4F **6/6**; rollback **2/2**; stability **60/60**; full matrix **750/750** at `--workers=2` (14.5 min); `--list` **750 tests in 22 files**; inline **208,160 chars**; spec parse and `git diff --check` clean.
- The three residual mutants fail 4/4 at the intended assertion; no timeout or call-driven failure is counted as a guard proof.
- All AUD-P5D-01..04 findings and the three residuals are CLOSED; QA-P5D-01..07 remain CLOSED.
- No application, test, workflow, plan, record, trust model or prior audit file was modified by this review; only this addendum is added to the QA report. The working tree is clean after the temp files are removed.
- I did not weaken, skip, delete or relax any test.
- Gate G5 is not declared by this report.

---

*Final residual-closure review authored by independent QA/QC on 2026-12-05; not the coder and not the Phase 5 auditor.*
