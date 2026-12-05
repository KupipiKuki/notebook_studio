# Notebook Studio - Phase 5 P5-C independent QA/QC report

**Scope:** P5-C dependency resilience and CI (S6-15, S6-16, S6-19): the missing-CodeMirror boot guard and panel in `scripts/notebook-studio.html`, the new `tests/phase5-c-dependency-ci.spec.js`, the workflow change in `.github/workflows/playwright.yml`, and the P5-C evidence in `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` section 3, `docs/security/Notebook_Studio_Trust_Model.md` section 7, and the P5-C cycle-log entry.

Reviewer: independent QA/QC (spawned reviewer; not the P5-C coder and not the Phase 5 auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD **`b817a5447c60daa8d67b32e87c3307828fa92abd`** ("P5-C: missing-CDN boot guard, pinned dependency inventory and full-suite CI (S6-15/S6-16/S6-19)") on top of `a611709` (P5-B auditor decision). The working tree was clean at the start and after every test and mutant run; the only repository change made by this review is this report.

**P5-C QA/QC verdict: PASS WITH FINDINGS.** The boot guard, the truthful missing-dependency panel, the current pinned dependency inventory, the workflow coverage, and every submitted evidence count are independently reproduced. The shipped app currently satisfies the reviewed S6-15/S6-16/S6-19 behavior, and the absent-guard, floating-version and spec-subset mutants are caught. The findings are test-strength and guard-depth issues plus one minor accessibility gap in the new failure panel, not a current application defect or a false evidence count. QA-P5C-01..04 and QA-P5C-06 are Low; QA-P5C-05 and QA-P5C-07 are Informational.

**Gate G5 is NOT declared by this report.** The record and cycle log correctly leave G5 to the independent auditor. Only that auditor may declare G5 on independently reproduced evidence.

---

## 1. Reviewed submission and scope

- **Commit under review:** `b817a5447c60daa8d67b32e87c3307828fa92abd`; parent `a611709463e54210ddddb4e60569e2eb85845e08`.
- **Commit file set (6 files, +394/-5 lines):**
  - `scripts/notebook-studio.html` (+51 lines: CSS panel, panel markup, boot guard).
  - `tests/phase5-c-dependency-ci.spec.js` (new, 199 lines).
  - `.github/workflows/playwright.yml` (syntax check + full suite instead of the Phase 1 spec subset).
  - `docs/security/Notebook_Studio_Trust_Model.md` (section 7 appended).
  - `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` (section 3 appended).
  - `docs/remediation/Notebook_Studio_Cycle_Log.md` (one P5-C entry).
- **Scope reviewed:** S6-15 missing-CDN behavior, S6-16 dependency inventory/integrity decision, S6-19 CI coverage, the prior-batch control, the P5-C evidence counts, and the relevant trust-model/record claims.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md` section 8 and Gate G5; `docs/remediation/Notebook_Studio_Phase5_Handoff.md` sections 7 and 10; implementation record sections 1 and 3; `docs/security/Notebook_Studio_Trust_Model.md` section 7; `.github/workflows/playwright.yml`; `tests/phase5-c-dependency-ci.spec.js`; `tests/helpers.js`; prior QA/audit reports. None was modified.
- **No app/test/workflow/plan/record change by this review.** The plan blob remains `9941b6ba12fc6423a3ec81a530c97ac72ac964fc`; `git diff --stat HEAD~1..HEAD -- docs/audit notebook_studio_remediation_plan.md` is empty.

---

## 2. Identity, diff confinement and invariants

Independently derived from git and the working tree before and after all runs:

| Item | Value |
| --- | --- |
| HEAD | `b817a5447c60daa8d67b32e87c3307828fa92abd` |
| Parent | `a611709463e54210ddddb4e60569e2eb85845e08` |
| Branch | `wp/phase1` |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `d8e470fc4bd991e7580ad548064453dd07afc0ba` |
| App SHA-256 (CRLF working tree) | `4EAD4CFBFD7CD81CF9C201A67B06AF7778EE74DC764A91C117CC2A16ED61AF47` |
| App bytes (CRLF working tree) | **255,907** |
| CRLF pairs / logical lines | **6,355 / 6,356** |
| Prior-batch control blob / CRLF SHA-256 | `5ad13720832330c68b487f99c0192e77b4364bdf` / `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` |
| Prior-batch control bytes / CRLF / lines | **254,087 / 6,304 / 6,305** |
| Plan blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |
| Workflow blob | `0f9cba2de6e0ed43f8388c19a616086be87afe74` |
| P5-C spec blob | `612f3183c9f725d610933f428daea88216cc20a3` |
| Trust-model blob | `8202689bb1a85d21baf2d8d5c3088398be872c41` |

**Diff confinement.** The task's suggested expression `git diff 5ad13720832330c68b487f99c0192e77b4364bdf..HEAD -- scripts/notebook-studio.html` is not a valid commit range because `5ad1372...` is a **blob** (the P5-A final app), not a commit. I therefore compared that blob to `HEAD:scripts/notebook-studio.html` (blob `d8e470f...`). The complete diff is three additions and nothing else:

1. `.dependency-failure` / `.dependency-failure-card` CSS (theme-token based, fixed overlay, `z-index: 3000`).
2. The hidden `#dependencyFailure` `role=alert` panel markup (lines 1530-1535).
3. The boot guard at the very top of the application IIFE (lines 1555-1562), immediately after `'use strict'` and before every other statement.

No storage key, `SCHEMA_VERSION`/`schemaVersion`, Studio Bus constant, output-persistence rule, export format, editor lifecycle, run generation, Pyodide queue, SQL scope or single-file packaging line changed. The app remains one self-contained HTML file and adds no runtime dependency, CDN or build step.

**Invariants re-checked in the live source:** `STATE_KEY = 'np_notebook_state'` and `SCHEMA_VERSION = 1` (lines 2279/2281); `np_notebook_state_recovery`, `np_theme`, `np_layout_width`, `gemini_studio_transfer_queue_v1` and `gemini_studio_bus_state_v2` remain the only storage keys used; `BUS_SCHEMA_VERSION = 2`; outputs are not persisted. The boot guard returns before `loadState()` (line 6331), before the first `localStorage.setItem('np_theme', ...)` (line 1834), and before any editor creation or app binding.

---

## 3. Method and independently reproduced evidence

Environment: Windows host, Node `v24.20.0`, Playwright `1.65.1`, Chromium and Firefox projects from `playwright.config.js`. Commands were run from the repository root. No auditor or other browser suite ran concurrently. No result below is a timeout or CDN-noise result.

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 207,454 chars** (matches the record) |
| `npx playwright test tests/phase5-c-dependency-ci.spec.js --reporter=list` | **8/8 passed** (5.4 s): S6-15 4/4 (2 origins x 2 browsers), S6-16 2/2, S6-19 2/2 |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (578 ms) |
| Prior-batch control via `NB_APP_PATH` (CRLF SHA-256 `AE964E5C...`) | **6 failed / 2 passed** (19.3 s): S6-15 4/4 failed, S6-16 2/2 failed, S6-19 2/2 passed; no timeouts, every failure an assertion |
| `npx playwright test tests/phase5-c-dependency-ci.spec.js --repeat-each=5 --workers=4 --reporter=list` | **40/40 passed** (21.9 s) |
| `npx playwright test --workers=2 --reporter=line` | **738/738 passed** clean first attempt (14.4 min), including rollback 2/2 |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (5.2 s) |
| `npx playwright test --list` | **738 tests in 21 files** |
| `node --check tests/phase5-c-dependency-ci.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity (bytes / SHA-256 / CRLF / lines) | **255,907 / `4EAD4CFB...` / 6,355 / 6,356**, matching record section 1.4 |
| Working tree after all runs | **clean** (`git status --porcelain` empty) |

**Control verification.** The prior-batch control file was hash-verified before use: 254,087 bytes, SHA-256 `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246`, 6,304 CRLF pairs and 6,305 lines. The `NB_APP_PATH` override warning was active for the run. The 6 failed / 2 passed split is exactly the recorded split: the control predates the guard/panel, so S6-15 and S6-16 fail by assertion, while S6-19 reads the current repository workflow and passes.

**No environment noise.** Unlike earlier Phase 5 full-matrix attempts, this 738/738 run had no Firefox boot timeout and no `fonts.gstatic.com` CORS error. The counts above are clean-run counts, not retries.

---

## 4. Test-strength analysis by row

### S6-15 - missing essential CDN

**What is genuinely exercised.** `page.route('**/codemirror/**', route.abort())` blocks the CodeMirror stylesheet, core script, every mode script and every addon. CodeMirror core is the essential dependency: with the guard removed in a temporary app copy, S6-15 failed **4/4** at the panel visibility assertion, proving the row is sensitive to the guard's absence. The guard is the first statement of the IIFE and returns before state load, editors, storage reads/writes and bindings. The panel text is truthful: it says CodeMirror could not be loaded, network access is required on first load, no notebook was opened, browser storage was not modified, and the user should reload. It makes no offline claim. The test checks the exact final `localStorage` key set (`['np_notebook_state']`) and exact seeded value, zero `.CodeMirror` and `.notebook-cell` elements, empty page errors, and a clean reload with the route restored that boots `solo.nb`. There is no `.skip`/`.only`/`fixme` and no fixed sleep (only the operational `test.setTimeout(120000)`).

**Gaps.** See QA-P5C-01 (guard placement and no-write contract not pinned), QA-P5C-02 (console allowlist can hide an application console error) and QA-P5C-06 (dead controls remain keyboard-reachable behind the panel). The row establishes the final storage shape, not the absence of transient writes or reads; a temporary app that wrote and removed `np_theme` before the guard passed **4/4**. A temporary app with the guard moved to immediately after `loadState()` also passed **4/4**, even though the record claims the guard runs before `loadState()` and storage access. The reload leg is meaningful for boot recovery but, because `seedStorage` re-seeds only when a key is absent, it does not by itself prove preservation across the reload; the pre-reload exact-state assertion is what proves storage was preserved during the blocked boot.

### S6-16 - dependency inventory and integrity decision

**What is genuinely exercised.** The guard/panel markers are present; every literal `src=`/`href=` HTTPS URL is collected and checked for HTTPS and a pinned `x.y.z`/`vX.Y.Z` segment (Google Fonts exempted by design); exact pins exist for CodeMirror core plus python/javascript/markdown modes, js-yaml 4.1.0, marked 12.0.2, DOMPurify 3.5.1, Pyodide 0.25.1 and sql.js 1.10.3; the Google Fonts Inter URL is present; no `integrity="sha..."` attribute exists; no CSP appears before the first `<script`; exactly one literal `http-equiv="Content-Security-Policy"` string exists; and the trust-model/record contain the required section and inventory markers. The current app's actual URL set matches the trust-model table, and all current code-carrying URLs are HTTPS and pinned.

**Gaps.** See QA-P5C-03 (the exact pin list is not the whole dependency set; an unlisted mode can drift) and QA-P5C-04 (the trust/record checks are marker-only; a contradictory SRI/CSP or offline claim can pass). The guard also does not prove that the one literal CSP is inside an iframe srcdoc; see QA-P5C-05.

### S6-19 - CI coverage

**What is genuinely exercised.** The workflow runs `node tests/check-inline-syntax.mjs` and a bare `npx playwright test` (not a spec path), installs `chromium firefox`, uploads `playwright-report/` with `upload-artifact@v4` under `if: ${{ !cancelled() }}`, and the record marks live GitHub Actions execution as environment-blocked. A temporary project copy whose workflow ran only `tests/phase4-f-static-guards.spec.js` failed S6-19 **2/2**, so the "full suite, not a subset" assertion is non-vacuous. The workflow trigger is branch-scoped to `wp/phase1`; that is a distribution choice, not a false CI claim.

**Gaps.** S6-19 is a static text guard; it does not execute GitHub Actions and does not inspect `playwright.config.js` for a `testIgnore`/`grep` subset. The record's parenthetical "(no runner/network)" overstates the environment limit because this host does have network access (the browser suite loads CDNs); see QA-P5C-07. The honest claim that CI was not run is not a false pass.

---

## 5. Prior-batch control and falsification mutants

All mutants were applied to copies under `%TEMP%\opencode\`. No tracked app, test, workflow, plan, record or audit file was edited. The app mutants were run with `NB_APP_PATH`; the workflow mutant used a temporary project containing copies of the spec, helpers, docs, app and a mutated workflow. Every temp file and directory was removed after use. "Survivor" means the targeted test still passed.

| # | Temporary mutation | Row | Observed | Interpretation |
| --- | --- | --- | --- | --- |
| a | Remove the boot guard | S6-15 / S6-16 | S6-15 **4/4 failed**; full spec 6 failed / 2 passed with S6-16 2/2 failed | Caught: the panel/guard evidence is non-vacuous |
| b | Change every `codemirror/5.65.16/` to `codemirror/@latest/` | S6-16 | **2/2 failed** at the floating-tag assertion | Caught: unpinned core/mode URLs are rejected |
| c | Change the workflow to `npx playwright test tests/phase4-f-static-guards.spec.js` | S6-19 | **2/2 failed** at the full-suite regex | Caught: a spec subset is rejected |
| d | Move the guard to immediately after `loadState();` | S6-15 | **4/4 passed** | **SURVIVOR** (QA-P5C-01): guard ordering before state load is not pinned |
| e | Write `np_theme` and remove it again before the guard | S6-15 | **4/4 passed** | **SURVIVOR** (QA-P5C-01): final-state-only storage check does not prove no writes |
| f | Add `console.error('Failed to load resource: injected app error')` at the top of the IIFE | S6-15 | **4/4 passed** | **SURVIVOR** (QA-P5C-02): the console allowlist hides this app error text |
| g | Change `mode/xml/xml.min.js` from 5.65.16 to 5.65.17 | S6-16 | **2/2 passed** | **SURVIVOR** (QA-P5C-03): unlisted mode/addon versions are not pinned |
| h | Change trust section 7.5 from "evaluated but not adopted" to "ADOPTED FOR EVERY ASSET" | S6-16 | **2/2 passed** | **SURVIVOR** (QA-P5C-04): the decision text is not pinned |
| i | Independent probe of keyboard focus on the blocked-boot panel | S6-15 UX | 0 focusable elements inside `#dependencyFailure`; 23 visible focusable controls outside; first Tab lands on `#btnNewNotebook` behind the overlay | QA-P5C-06: the panel is not modal and the uninitialized UI is not inert |

The required mutants (remove the guard, unpin a dependency, weaken the workflow to a spec subset) are all caught. The four survivors map directly to the findings below. The app blob/SHA, bytes, CRLF count and clean tree were re-verified after the mutant runs.

---

## 6. Findings

### QA-P5C-01 - Low - S6-15 does not pin the guard's placement or the no-write/no-read contract

- **Evidence:** The current source is correct: the guard is the first statement in the IIFE (lines 1555-1562), before `loadState()` (line 6331), the `np_theme` read (line 6283), the first storage write (line 1834), editor creation and bindings. But S6-15 only asserts the final `localStorage` key set/value, no editor DOM, no page error and a successful reload. A temporary app with the guard moved to immediately after `loadState();` passed **4/4**, and a temporary app that wrote `np_theme` then removed it before the guard also passed **4/4**. S6-16 checks only that the guard/panel markers exist (`toContain`), not their order or the absence of storage calls. Record section 3.2 claims the guard runs before `loadState()`, editor creation, storage access and bindings; the test does not enforce that claim. The test name says storage is "untouched", but the assertion is final-state equality.
- **Impact:** a future regression that reads or transiently writes storage before deciding the dependency is missing would still be green. The current implementation does not have this defect; the evidence is weaker than the record's wording.
- **Recommendation:** add a static order assertion (guard index before the first `localStorage.`/`loadState()` reference) and/or an init-script counter for `Storage.prototype.getItem`/`setItem` that asserts zero notebook/theme reads and zero writes during the blocked boot. Keep the exact final-state check as an additional assertion.

### QA-P5C-02 - Low - S6-15's console allowlist can suppress an application console error

- **Evidence:** `trackErrors` is given `['Failed to load resource', 'net::ERR', 'NS_ERROR']`, and the test's separate `unexpectedConsole` filter additionally allows `Load failed` (lines 37-39, 79-81). These are substring filters, not request-URL correlations. A temporary app that logs `console.error('Failed to load resource: injected app error')` at the top of the IIFE passed S6-15 **4/4**: the message was hidden by both filters. Uncaught exceptions are still caught by the separate, unfiltered `pageErrors` array, so this is specifically an app `console.error` blind spot.
- **Impact:** the "no unexpected console error" half of S6-15 is weaker than its wording. A real app console error that happens to contain the browser's blocked-resource wording would not be reported.
- **Recommendation:** correlate each allowed failure with a blocked CodeMirror URL (for example, count expected blocked requests and match each console entry to one), or assert that every console error references a blocked codemirror request URL rather than using a generic substring allowlist. Keep the app-error channel separate.

### QA-P5C-03 - Low - S6-16 pins a subset, not the "whole dependency set"

- **Evidence:** The exact pin list covers CodeMirror core, python/javascript/markdown modes, js-yaml, marked, DOMPurify, Pyodide and sql.js (lines 127-140), but the app also loads xml/css/htmlmixed/yaml/sql modes, closebrackets/matchbrackets/comment addons and `codemirror.min.css`. Those extra URLs are only checked by the generic "looks like a semver segment" regex. A temporary app changing `codemirror/5.65.16/mode/xml/xml.min.js` to `5.65.17` passed S6-16 **2/2**. Record section 3.4 calls the list the "exact pinned inventory (whole dependency set)"; the check is only a subset. The trust-model table does list all modes/addons correctly, but the guard does not enforce that table against the app.
- **Impact:** a mixed CodeMirror core/mode version (a real compatibility risk) can be introduced without failing S6-16. The inventory remains pinned in the sense of not using `@latest`, but it is not the exact set claimed.
- **Recommendation:** build one expected URL list for every external asset (including modes, addons, CSS, Pyodide and sql.js) and assert set equality against the app, or assert each expected URL exactly and assert that no extra external URL appears. Optionally derive the expected set from the trust-model table to keep the two in sync.

### QA-P5C-04 - Low - S6-16 documentation checks are marker-only; a contradictory claim can pass

- **Evidence:** S6-16 checks that the trust model contains `## 7. Phase 5`, the dependency names/versions, `SRI`, `CSP`, `file://` and `no offline-execution claim`, and that the record contains `## 3. Batch P5-C`, `Dependency inventory`, `SRI`, `CSP` and `offline` (lines 150-177). It does not pin the decision sentence, the negative/positive polarity, or the record's version table. A temporary trust-model copy changing "are **evaluated but not adopted** in this" to "are **ADOPTED FOR EVERY ASSET** in this" passed S6-16 **2/2**. A positive "the app works fully offline" sentence could likewise be added without removing the required negative phrase. The record markers do not include the version values at all.
- **Impact:** the current trust model and record are accurate, but a future contradictory or overstated claim could survive the guard. The evidence would then be dishonest while the test stayed green.
- **Recommendation:** pin the exact decision wording (or the exact table row) for "evaluated but not adopted", assert the absence of contradictory adoption/offline claims in the decision sections, and include the exact record inventory values (versions and bytes/pins where applicable). Keep the marker checks as a secondary check.

### QA-P5C-05 - Informational - The CSP assertion comment/count is inaccurate and brittle

- **Evidence:** The app contains two intentional CSP metas inside sandboxed iframe `srcdoc` documents: `buildCssPreviewFrame` (line 2242, literal `http-equiv="Content-Security-Policy"`) and `buildJsRunnerSrcdoc` (line 3741, escaped quotes in a JS string). The spec counts literal `http-equiv="Content-Security-Policy"` occurrences and expects exactly one, and its comment says the only CSP is inside the JavaScript runner's srcdoc (lines 142-148). That comment is wrong: the CSS preview also has one. The "no top-level CSP" part is currently true (no CSP before the first `<script`), but the count is a formatting artifact: re-escaping the JS runner string, or adding a top-level CSP later with one srcdoc CSP removed, could confuse the assertion in either direction.
- **Impact:** the current no-top-level-CSP claim is true and unchanged; this is a guard-comment/robustness issue, not a current security defect.
- **Recommendation:** assert that every CSP occurrence is inside an iframe `srcdoc` builder (or outside the document markup), rather than counting escaped literals; correct the comment to name both srcdoc CSPs. Keep the explicit "no SRI attributes" check.

### QA-P5C-06 - Low - The failure panel is not modal; dead controls behind it remain keyboard-reachable

- **Evidence:** On a blocked boot, `#dependencyFailure` is a full-screen fixed overlay with `role=alert`, but it is not `role=dialog`, it has no focusable content, and the underlying app shell is not `inert` or `aria-hidden`. An independent Chromium probe found **0** focusable elements inside the panel and **23** visible focusable controls outside it; the first Tab lands on `#btnNewNotebook` behind the overlay. Because the IIFE returned before bindings, those controls are dead. The panel is visually blocking for pointer users but not for keyboard or assistive-technology users.
- **Impact:** in the missing-CDN state, keyboard users can tab into an uninitialized UI behind the failure message. The panel text and storage behavior are correct, so this is a graceful-failure accessibility gap, not a data or security defect.
- **Recommendation:** while the panel is shown, mark the uninitialized app shell `inert` (and optionally `aria-hidden`), focus the panel heading or a panel control, and add a keyboard-focused assertion to S6-15 (Tab must not reach a background control). This is a small, testable change.

### QA-P5C-07 - Informational - "environment-blocked (no runner/network)" overstates the limit

- **Evidence:** Record section 3.3 says CI execution is "environment-blocked here (no runner/network)" and section 3.6 says "CI was not executed on GitHub in this environment". The substantive claim is honest: no GitHub Actions run was performed and no CI pass is claimed. However, the host does have network access; the full browser suite loads the CDN assets successfully. The limitation is the absence of a GitHub Actions runner, not the absence of network.
- **Impact:** wording only. A reader could infer the local network was unavailable, which is not the reason CI was not executed.
- **Recommendation:** say "no GitHub Actions runner in this environment" and record that the workflow was not executed on GitHub; keep the local workflow/syntax/full-suite evidence. Optionally note the workflow is branch-scoped to `wp/phase1`.

---

## 7. Evidence-honesty assessment

The submitted counts are accurate and independently reproduced:

- P5-C **8/8**, prior-batch control **6 failed / 2 passed** (S6-15 4/4 failed, S6-16 2/2 failed, S6-19 2/2 passed), stability **40/40**, full matrix **738/738** at `--workers=2`, rollback **2/2**, `--list` **738 tests in 21 files**, inline syntax **207,454 chars**, spec parse and `git diff --check` clean.
- The app identity (blob `d8e470f...`, SHA-256 `4EAD4CFB...`, 255,907 bytes, 6,355 CRLF, 6,356 lines) matches record section 1.4.
- The record's 13.5-minute full-matrix duration is a timing statement; this host took 14.4 minutes. That is normal variance, not a discrepancy in the pass count.
- The control identity (254,087 bytes, SHA-256 `AE964E5C...`, 6,304 CRLF, 6,305 lines) was verified before the control run; the 6/2 split matches the record. No timeout or CDN-noise result was counted as a pass.
- The record correctly says the blocked route is a labeled API-boundary double, not a real offline machine; that optional dependencies (fonts, marked/DOMPurify/js-yaml, Pyodide/sql.js) are not blocked in S6-15; and that live GitHub Actions execution is not claimed.
- The record's "storage is byte-identical" describes the final state accurately. The test name "leaves storage untouched" and the panel's "browser storage was not modified" are stronger than the final-state assertion; see QA-P5C-01.
- The record's "pinned inventory (whole dependency set)" is broader than the exact list; see QA-P5C-03.
- The spec's "only CSP is inside the JavaScript runner's srcdoc" comment is inaccurate (there are two srcdoc CSPs); the record's "no top-level CSP meta" claim is accurate. See QA-P5C-05.
- The "environment-blocked" claim is honest about not running GitHub Actions, but its "(no runner/network)" parenthetical is imprecise. See QA-P5C-07.

No false pass, no offline-compatibility claim, and no claim that live CI ran. The current trust model and record do not overstate the S6-15 runtime evidence beyond the guard-order/no-write wording noted above.

---

## 8. Residual risks and limitations

- **Route-abort double, not a real offline machine.** S6-15 aborts the CodeMirror request set with Playwright; true CDN-denied operation and DNS/proxy failures remain outside the matrix. This is stated in the record and is acceptable as a labeled double.
- **Optional dependencies are not blocked in S6-15.** The row does not re-block fonts, marked, DOMPurify, js-yaml, Pyodide or sql.js; their fail-closed/lazy errors are covered by earlier phases. The record states this limitation.
- **CI is not executed on GitHub.** The workflow file and the equivalent local commands are verified, but no runner execution, artifact upload or branch-protection result is observed. This is honestly marked environment-blocked, not passed.
- **Workflow scope.** The workflow triggers on `wp/phase1` only. If the branch is merged and CI must run on `main`, the trigger list needs a deliberate update; that is outside P5-C.
- **Guard depth.** S6-15 does not instrument storage reads/writes or pin guard ordering (QA-P5C-01); S6-16 is marker/subset based (QA-P5C-03/04) and its CSP count is brittle (QA-P5C-05); the console allowlist is substring based (QA-P5C-02). The current implementation is correct on these points, but the guards would not catch all regressions.
- **Failure-panel accessibility.** The panel is visible, truthful and storage-safe, but the underlying uninitialized controls remain focusable (QA-P5C-06). This is a tested accessibility subset scope (no real screen-reader run) and is not a claim of full WCAG conformance.
- **Browser/origin scope.** Chromium + Firefox on `file://` and loopback HTTP; WebKit, real OS pickers, real Pyodide/matplotlib/sql.js and true network-denial remain outside the matrix.
- **No app defect claimed.** The reviewed behavior is correct in the current build; the findings are test-strength, documentation-guard and minor failure-state UX issues.

---

## 9. Gate G5 status

**Gate G5: NOT DECLARED.** This report reviews only P5-C. The Phase 5 record and cycle log also leave G5 to the independent auditor. The auditor decides G5 on independently reproduced evidence; nothing in this report declares it.

---

## 10. Verdict and attestation

**P5-C QA/QC verdict: PASS WITH FINDINGS.** The missing-CDN boot guard is real, first in the IIFE, non-destructive in the tested blocked-boot case, and the panel text makes no offline claim. The dependency inventory matches the current external URLs and versions; the SRI/CSP decision is evaluated and documented; the workflow runs the inline-syntax check and the full Chromium + Firefox suite and uploads the report. All submitted evidence counts are reproduced. The findings QA-P5C-01..04 and QA-P5C-06 are Low test-strength/UX gaps; QA-P5C-05 and QA-P5C-07 are Informational. None is a current application defect, a false test pass or a false Gate G5 claim.

Attestation:

- App blob `d8e470f...`, SHA-256 `4EAD4CFB...`, 255,907 bytes, 6,355 CRLF, 6,356 lines; the diff from the P5-A final blob is the 51-line guard/panel addition only.
- P5-C **8/8**; Phase 4 static guards **6/6**; prior-batch control **6 failed / 2 passed**; stability **40/40**; full matrix **738/738** at `--workers=2`; rollback **2/2**; `--list` **738 tests in 21 files**; inline syntax **207,454 chars**; spec parse and `git diff --check` clean.
- The prior-batch control file was hash-verified before use; no timeout or CDN-noise result was counted as a pass.
- No application, test, workflow, plan, record, trust-model or prior audit file was modified by this review. Every temporary mutant was removed; the working tree is clean.
- I did not weaken, skip, delete or relax any test. No test was added or changed by this review; the only repository change is this report.
- Gate G5 is not declared by this report.

---

## Addendum (2026-12-05): QA-P5C-01..07 closure on `8190d19`

**Remediation reviewed:** HEAD **`8190d1932f115b743c0b75b1382e4fba123d73dc`** ("P5-C QA remediation: guard-order/no-write proofs, exact inventory and inert failure panel"), parent `a213b6a` (this report), base `b817a54`. Branch `wp/phase1`; the working tree was clean before and after every run. The remediation commit touches only `scripts/notebook-studio.html`, `tests/phase5-c-dependency-ci.spec.js`, the implementation record (§3, including §3.7) and the cycle log. The workflow is unchanged from `b817a54`; the plan, trust model, rollback fixture and prior audit reports were not modified.

**Final verdict: PASS.** All QA-P5C-01..07 are **CLOSED** on `8190d19`; no open finding remains. The historical PASS WITH FINDINGS verdict above is superseded by this addendum. **Gate G5 remains NOT DECLARED.**

### A.1 Identity and diff confinement

| Item | Value |
| --- | --- |
| Remediation HEAD | `8190d1932f115b743c0b75b1382e4fba123d73dc` |
| Parent / base | `a213b6a` / `b817a54` |
| Branch | `wp/phase1` |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| App SHA-256 (CRLF working tree) | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| App bytes (CRLF working tree) | **256,613** |
| CRLF pairs / logical lines | **6,373 / 6,374** |
| Prior-batch control blob / SHA-256 | `5ad1372...` / `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` |
| Prior-batch control bytes / CRLF / lines | **254,087 / 6,304 / 6,305** |

The app identity matches record §1.4 and the new §3.7 row exactly. The app diff from the P5-C candidate `d8e470f...` is limited to the failure-panel focus/inert/tabindex/Tab-trap code (20 added / 2 changed lines). No storage key, `SCHEMA_VERSION`/`schemaVersion`, Studio Bus contract, output-persistence rule, export format, workflow command or runtime dependency changed.

### A.2 Finding status

| Finding | Status | Closure evidence |
| --- | --- | --- |
| **QA-P5C-01** | **CLOSED** | S6-15 now asserts the guard source index is before `loadState();` (spec lines 52-58) and seeds/instruments `localStorage.setItem` in one init script, asserting zero app writes (lines 65-76, 116-124). Temp app writing then removing `np_theme`: **4/4 failed** at `storage.writes`. Temp app moving the guard after `loadState();`: **4/4 failed** at `guardIndex < loadStateIndex` (254,736 vs 254,412). Shipped app passes 8/8. |
| **QA-P5C-02** | **CLOSED** | Every console error must now contain `codemirror` in its message text or location URL, and at least one CodeMirror request must have failed (lines 42, 50, 126-131). Injected `console.error('Failed to load resource: injected app error')`: **4/4 failed** with the exact message and app URL reported. |
| **QA-P5C-03** | **CLOSED** | S6-16 pins the exact 19-URL tag set (lines 160-187), keeps every HTTPS reference in the file inside the pinned allowlist (lines 189-214), and pins the Pyodide/sql.js lazy-loader strings. Temp app changing `mode/xml/xml.min.js` to `5.65.17`: **2/2 failed** at the tag-set equality. |
| **QA-P5C-04** | **CLOSED** | S6-16 pins the exact "Subresource Integrity and a strict Content-Security-Policy are **evaluated but not adopted**" text and the "separate, separately tested work" text, and rejects an uppercase `ADOPTED` claim near SRI/CSP in the trust model and record (lines 241-257). Temp trust model changing the decision to `**ADOPTED FOR EVERY ASSET**`: **2/2 failed**. |
| **QA-P5C-05** | **CLOSED** | The app has exactly **2** `Content-Security-Policy` occurrences (the CSS preview's literal srcdoc meta and the JS runner's escaped srcdoc meta), with **no** CSP before the first `<script` and **0** `integrity="sha..."` attributes. S6-16 asserts the count of 2 and still asserts no top-level CSP (lines 219-222). |
| **QA-P5C-06** | **CLOSED** | The guard now gives the panel `tabindex="-1"`, focuses it, marks every other body child `inert`/`aria-hidden`, and captures Tab to keep focus on the panel. S6-15 asserts the panel is focused, at least one sibling is inert, a background `focus()` call cannot move focus, and Tab leaves focus on the panel (lines 90-113). Temp app with the focus/inert block removed but the panel still visible: **4/4 failed** at `toBeFocused`. |
| **QA-P5C-07** | **CLOSED** | Record §3.3 now says "no GitHub Actions runner in this environment" instead of "no runner/network"; network availability is no longer misstated. The only remaining "no runner/network" text is the historical QA finding label and the record §3.7 finding row; neither is a current limitation claim. |

No test was weakened, skipped, deleted or relaxed. The spec still has no `.skip`/`.only`/`fixme` and no fixed sleep; its only timeout is the operational `test.setTimeout(120000)`.

### A.3 Independently reproduced evidence

Environment: Windows host, Node `v24.20.0`, Playwright `1.65.1`, Chromium + Firefox. No auditor or other browser suite ran concurrently. No timeout or CDN-noise result was counted as a pass.

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 208,160 chars** (matches the record) |
| `npx playwright test tests/phase5-c-dependency-ci.spec.js --reporter=list` | **8/8 passed** (5.4 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (599 ms) |
| Prior-batch control via `NB_APP_PATH` (hash-verified `AE964E5C...`, 254,087 bytes) | **6 failed / 2 passed** (3.3 s): S6-15 4/4 failed at the source-order guard check, S6-16 2/2 failed, S6-19 2/2 passed; no timeouts |
| Stability `--repeat-each=5 --workers=4` | **40/40 passed** (21.9 s) |
| Full `npx playwright test --workers=2` | **738/738 passed** clean first attempt (14.4 min), including rollback 2/2 |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (5.9 s) |
| `npx playwright test --list` | **738 tests in 21 files** |
| `node --check tests/phase5-c-dependency-ci.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity | **256,613 bytes / `7220600B...` / 6,373 CRLF / 6,374 lines**, matching record §1.4/§3.7 |

### A.4 Remediation mutant results

All mutants were applied to copies under `%TEMP%\opencode\`; no tracked file was edited. The app mutants used `NB_APP_PATH`; the trust-model mutant used a temporary project containing the current spec, helpers, docs and app. All temp files/directories were removed afterwards.

| # | Temporary mutation | Target row | Observed | Status |
| --- | --- | --- | --- | --- |
| a | Write then remove `np_theme` before the guard | S6-15 | **4/4 failed** (`storage.writes` non-empty) | QA-P5C-01 CLOSED |
| b | Move the guard after `loadState();` | S6-15 | **4/4 failed** (`guardIndex` 254,736 > `loadStateIndex` 254,412) | QA-P5C-01 CLOSED |
| c | Inject `console.error('Failed to load resource: injected app error')` | S6-15 | **4/4 failed** (no CodeMirror correlation) | QA-P5C-02 CLOSED |
| d | Change `mode/xml/xml.min.js` to 5.65.17 | S6-16 | **2/2 failed** (tag-set equality) | QA-P5C-03 CLOSED |
| e | Change trust §7.5 to `**ADOPTED FOR EVERY ASSET**` | S6-16 | **2/2 failed** (exact decision text/regex) | QA-P5C-04 CLOSED |
| f | Remove the panel focus/inert block but keep the panel visible | S6-15 | **4/4 failed** (`toBeFocused`) | QA-P5C-06 CLOSED |

The shipped added behavior (source-order guard, zero-write storage instrumentation, exact inventory, exact decision text, two srcdoc CSPs, focused/inert panel) passes every row. The required closure mutants are caught.

### A.5 Residual limitations

- **Console correlation is textual.** The specified injected `console.error('Failed to load resource: injected app error')` is caught 4/4, but a temporary app error that itself contains the word `codemirror` (for example `console.error('Failed to load resource: codemirror app error')`) still passes 4/4. The original broad-allowlist blind spot is closed for the required mutant and for any error without a CodeMirror mention; a deliberately self-labelled app error remains a narrow residual, not a reopening of QA-P5C-02.
- **S6-15 remains a route-abort double**, not a real offline machine. Optional dependencies are still not blocked in S6-15; their fail-closed/lazy errors remain covered by earlier phases.
- **The focus/inert behavior is verified in Chromium and Firefox**, the committed matrix. Browsers without `inert` support are outside the matrix; the panel is still visible and storage-safe there, but the Tab trap depends on the keydown handler.
- **S6-16 is a textual source guard.** The exact current URL set, allowlist and decision phrases are pinned; a deliberately contradictory synonym not matching the pinned text or the `ADOPTED` regex is outside the guard's reach.
- **CI was not executed on GitHub.** The workflow and equivalent local commands are verified; this remains honestly environment-blocked and is not counted as a pass.
- **No app defect is claimed.** The app behavior is correct in the tested matrix; the residuals are guard-depth/limited-scope observations.

### A.6 Final attestation

- All seven QA-P5C findings are **CLOSED** on `8190d19`; final P5-C verdict is **PASS**.
- App identity matches record §1.4/§3.7 exactly; the app diff from the P5-C candidate is the failure-panel focus/inert treatment only.
- P5-C **8/8**, Phase 4 static guards **6/6**, prior-batch control **6 failed / 2 passed**, stability **40/40**, full matrix **738/738** at `--workers=2`, rollback **2/2**, `--list` **738 tests in 21 files**, inline syntax **208,160 chars**, spec parse and `git diff --check` clean.
- No app, test, workflow, plan, record, trust-model or prior audit file was modified by this review. Every temporary mutant was removed; the working tree is clean.
- I did not weaken, skip, delete or relax any test. The only repository change from this review is this addendum.
- Gate G5 is **NOT DECLARED** by this report.

---

## Addendum (2026-12-05): AUD-P5C-01..06 closure on `dca9d55`

**Remediation reviewed:** HEAD **`dca9d554180ea0915290155504c9d84002f74400`** ("P5-C auditor remediation: guard-depth proofs, exact order, offline negative and documented partial failure"), parent `55a7d55` (the P5-C auditor decision), on top of the prior QA closure `a3cfe95`. Branch `wp/phase1`; the working tree was clean before and after every run. The coder commit touches only `tests/phase5-c-dependency-ci.spec.js`, the implementation record (new §3.8 and the §3.6 core-only note), the trust model §7.4 and the cycle log. **The app is unchanged**: blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256 `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, **256,613 bytes / 6,373 CRLF / 6,374 lines**, matching record §1.4/§3.7. The workflow, plan, rollback fixture and prior audit/QA reports were not modified.

**Final verdict: PASS.** All six auditor findings are **CLOSED** on `dca9d55`: AUD-P5C-01 by the required documentation (the core-only third-party page errors are a disclosed, accepted limitation), AUD-P5C-02..06 by strengthened tests that catch the specified mutants. The narrow residuals in A.5 are documented limitations, not current P5-C defects. **Gate G5 remains NOT DECLARED.**

### A.1 Finding status

| Finding | Status | Independent closure evidence |
| --- | --- | --- |
| **AUD-P5C-01** | **CLOSED (documented)** | Record §3.6 and trust §7.4 now state that a core-only CodeMirror failure still shows the panel, inerts the background and leaves storage untouched, while mode/addon scripts throw `CodeMirror is not defined` before the inline guard. S6-15 deliberately keeps the whole-set abort (`**/codemirror/**`, spec line 76). Independent core-only probe (block only `**/codemirror.min.js`): **11 page errors** in both Chromium and Firefox, all `CodeMirror is not defined`; panel focused, **8/8** non-panel/non-script siblings inert+aria-hidden, **0** storage writes, key set exactly `['np_notebook_state']`, seeded value unchanged. The docs are truthful. |
| **AUD-P5C-02** | **CLOSED** | S6-15 now records `setItem`, `removeItem` and `clear` and asserts zero recorded operations (spec lines 80-103, 149-155). The static proof requires only comments/whitespace between `'use strict';` and the guard and requires the guard before the first `localStorage` token (lines 52-73). Temp `removeItem` before the guard: **4/4 failed**; temp `clear` before the guard: **4/4 failed**; temp `removeItem` inside the guard: **4/4 failed** with `remove:np_theme`; temp named-property write+delete before the guard: **4/4 failed** at source order. The named-property write+delete **inside** the guard after the check passes **4/4** — documented residual A.5. |
| **AUD-P5C-03** | **CLOSED** | S6-15 now requires `inertSiblings === totalSiblings` for every non-panel/non-script body child and both `inert` and `aria-hidden="true"` (lines 123-140). Temp app inerting only the `app-header`: **4/4 failed** with 2 inert of 8 siblings. Shipped app passes 8/8. |
| **AUD-P5C-04** | **CLOSED** | S6-15 asserts the panel text does not match `/\boffline\b/i` (lines 115-116). Temp panel copy "Works fully offline.": **4/4 failed**. The shipped panel has no offline claim. |
| **AUD-P5C-05** | **CLOSED** | S6-16 compares the unsorted exact 19-URL tag order (line 226) and uses the quote/space-tolerant SRI regex `\sintegrity\s*=\s*['"]sha(256|384|512)-/i` (line 258). Temp app reordering the core and Python-mode tags: **2/2 failed** at tag-order equality. Temp app adding `integrity='sha256-AAAA'`: **2/2 failed** at the SRI regex. |
| **AUD-P5C-06** | **CLOSED** | S6-15 now requires each console error to have a CodeMirror location URL or the pinned CodeMirror prefix in the message text (lines 160-169); `pageErrors` remain separately unfiltered. Temp generic error after the guard: **4/4 failed** at the correlation check; temp self-labelled `codemirror app error` after the guard: **4/4 failed** at the same check. The original textual residual is closed for these mutants; the text branch is a prefix, see A.5. |

No test was weakened, skipped, deleted or relaxed. The spec still has no `.skip`/`.only`/`fixme` and no fixed sleep; its only timeout is the operational `test.setTimeout(120000)`.

### A.2 Independently reproduced evidence

Environment: Windows host, Node `v24.20.0`, Playwright `1.65.1`, Chromium + Firefox, `file://` + loopback HTTP. No auditor or other suite ran concurrently. No timeout or CDN-noise result was counted as a pass.

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 208,160 chars** (matches the record) |
| `npx playwright test tests/phase5-c-dependency-ci.spec.js --reporter=list` | **8/8 passed** (5.5 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (961 ms) |
| Prior-batch control via `NB_APP_PATH` (hash-verified `AE964E5C...`, 254,087 bytes) | **6 failed / 2 passed** (3.2 s): S6-15 4/4 failed at source order, S6-16 2/2 failed, S6-19 2/2 passed; no timeouts |
| Stability `--repeat-each=5 --workers=4` | **40/40 passed** (25.8 s) |
| Full `npx playwright test --workers=2` first pass | **737/738 passed** (14.5 min); one non-P5-C failure, see below |
| Failed test rerun (`phase2b-js-isolation` S3-06) | **4/4 passed** (5.9 s) |
| Full clean rerun `--workers=2` | **738/738 passed** (13.9 min), including rollback 2/2 |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (6.4 s) |
| `npx playwright test --list` | **738 tests in 21 files** |
| `node --check tests/phase5-c-dependency-ci.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity | **256,613 bytes / `7220600B...` / 6,373 CRLF / 6,374 lines**; blob `84342be...` |

**Non-P5-C first-pass failure.** The first full pass failed one Phase 2 test, `tests/phase2b-js-isolation.spec.js:497` S3-06 `@file`, at `expect(cellOutput).toContain('Out: undefined,undefined')`; it received `Out: 1,true`. This is an assertion in a Phase 2 JS-isolation row, not a P5-C row and not a timeout. The exact S3-06 test reran **4/4** and the clean full rerun was **738/738**. The first pass is not counted as a pass; the clean rerun is the reported full-matrix result. The failure is consistent with a test-isolation/order flake under parallel load, not a P5-C behavior change (the app is unchanged from the audited `84342be...` bytes).

### A.3 Independent mutant and probe results

All mutants were applied to copies under `%TEMP%\opencode\`; no tracked file was edited. App mutants used `NB_APP_PATH`; the core-only probe used a temporary project with the current app and helpers. All temp files/directories were removed afterwards.

| # | Temporary mutation/probe | Target | Observed | Status |
| --- | --- | --- | --- | --- |
| a | `localStorage.removeItem(...)` before the guard | S6-15 | **4/4 failed** (guard before first `localStorage` token) | AUD-P5C-02 CLOSED |
| b | `localStorage.clear()` before the guard | S6-15 | **4/4 failed** (guard before first `localStorage` token) | AUD-P5C-02 CLOSED |
| c | `localStorage.removeItem('np_theme')` inside the guard | S6-15 | **4/4 failed** (`remove:np_theme` recorded) | AUD-P5C-02 CLOSED |
| d | Named-property write+delete before the guard | S6-15 | **4/4 failed** at source order | AUD-P5C-02 CLOSED |
| e | Named-property write+delete inside the guard, after the check | S6-15 | **4/4 passed** | **documented residual A.5** |
| f | Inert only the `app-header` | S6-15 | **4/4 failed** (2 inert / 8 siblings) | AUD-P5C-03 CLOSED |
| g | Add "Works fully offline." to the panel | S6-15 | **4/4 failed** at the offline negative | AUD-P5C-04 CLOSED |
| h | Reorder the core and Python-mode script tags | S6-16 | **2/2 failed** at tag-order equality | AUD-P5C-05 CLOSED |
| i | Add `integrity='sha256-AAAA'` to the core script | S6-16 | **2/2 failed** at the SRI regex | AUD-P5C-05 CLOSED |
| j | Inject generic `console.error('Failed to load resource: injected app error')` after the guard | S6-15 | **4/4 failed** at console correlation | AUD-P5C-06 CLOSED |
| k | Inject `console.error('... codemirror app error')` after the guard | S6-15 | **4/4 failed** at console correlation | AUD-P5C-06 CLOSED |
| l | Core-only probe: abort only `**/codemirror.min.js` | S6-15 scenario | Panel visible/focused; 8/8 inert; 0 storage writes; key/state unchanged; **11 `CodeMirror is not defined` page errors** in both browsers | AUD-P5C-01 documented |

The required mutants for AUD-P5C-02..06 are caught. The one survivor (named-property write+delete inside the guard) is exactly the residual anticipated by the task and is recorded in A.5. The core-only page-error behavior is documented and accepted; it is not a current app-storage or panel defect.

### A.4 Documentation truthfulness

- Record §3.6 now records the partial core-only failure: panel shows, background inert, storage untouched, mode/addon scripts throw `CodeMirror is not defined` before the inline guard, and S6-15 intentionally aborts the whole set. The independent probe matches this description (11 page errors in both browsers; panel/storage/inert contract intact).
- Trust §7.4 adds the same limitation and calls the mode-script errors "third-party script noise, not an app error." The panel copy itself remains truthful and makes no offline claim.
- Record §3.8 and the cycle log describe the strengthened tests without claiming that the core-only page errors are eliminated. The app blob/SHA/bytes/CRLF/lines are unchanged and match both §1.4 and §3.7.
- The S6-15 whole-set abort is retained at spec line 76. No test was changed to hide the partial failure.

### A.5 Residual limitations

- **Named-property storage writes inside the guard are not intercepted.** The test wraps `Storage.prototype.setItem/removeItem/clear` and proves no statement occurs before the guard; a named-property write+delete *inside* the guard after the check restores the final state and passes **4/4**. This is the residual the task anticipated. A strict no-write proof for that shape would need an instrumented `localStorage` proxy or a storage-access CSP, not a method wrapper.
- **Core-only CDN failure still produces 11 third-party page errors.** The app's panel/storage/inert behavior is correct, but mode/addon scripts execute against an undefined global before the inline guard. This is documented in record §3.6/trust §7.4 and is accepted for P5-C; P5-E should not lose it if it treats the handoff's "no page error" literally.
- **Console text correlation uses a pinned prefix, not a full exact tag URL.** The generic and self-labelled `codemirror` mutants are caught 4/4, but an app error whose text contains `https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.16/` would pass the text branch. The location-URL branch is stronger when the browser reports the failed URL.
- **Offline negative is literal `offline`.** `/\boffline\b/i` catches "offline"/"Works fully offline." but not "off-line", "without network" or "no internet". The current panel makes no such claim.
- **S6-16 retains a prefix allowlist.** The exact 19-tag order and single-quoted SRI shape are now pinned; a new URL under an allowed prefix would still pass the allowlist. This is the auditor's informational note, retained deliberately.
- **Route-abort double, CI and browser scope remain unchanged.** True network denial, live GitHub Actions, WebKit, real Pyodide/matplotlib/sql.js and real OS pickers remain outside the matrix. CI is environment-blocked, not passed.

### A.6 Final attestation

- All six AUD-P5C findings are **CLOSED** (AUD-P5C-01 documented; AUD-P5C-02..06 by the specified mutants). Final P5-C verdict is **PASS**.
- App blob `84342be...`, SHA-256 `7220600B...`, 256,613 bytes / 6,373 CRLF / 6,374 lines; the remediation commit changes tests/docs only.
- P5-C **8/8**, Phase 4 static guards **6/6**, prior-batch control **6 failed / 2 passed**, stability **40/40**, clean full rerun **738/738** at `--workers=2`, rollback **2/2**, `--list` **738 tests in 21 files**, inline syntax **208,160 chars**, spec parse and `git diff --check` clean. The first full pass was **737/738** with one non-P5-C Phase 2 assertion failure; the affected test reran 4/4 and the clean rerun was 738/738. No timeout or noise was counted as a pass.
- No app, test, workflow, plan, record, trust-model or prior audit file was modified by this review. Every temporary mutant/probe was removed; the working tree is clean.
- I did not weaken, skip, delete or relax any test. The only repository change from this review is this addendum.
- Gate G5 is **NOT DECLARED** by this report.
