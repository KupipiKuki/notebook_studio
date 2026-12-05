# Notebook Studio - Phase 5 P5-B independent QA/QC report

**Scope:** P5-B UI-state matrix and containment (S6-08..S6-14): `tests/phase5-b-ui-states.spec.js`, the test-only fixture `tests/fixtures/phase5-large-plot.png`, and the P5-B evidence in `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` section 2 and the P5-B cycle-log entry. No application change is included in this batch.

Reviewer: independent QA/QC (spawned reviewer; not the P5-B coder and not the Phase 5 auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD **`4fecf2ffd1823e0830501ebbc9e003ec776b326d`** ("P5-B: UI state matrix and containment (S6-08..S6-14)") on top of `4a9f9e0` (P5-A auditor decision amendment); `origin/wp/phase1` is `07630d4`. The working tree was clean at the start and after the test/mutant runs; the only repository change made by this review is this report.

**P5-B QA/QC verdict: PASS WITH FINDINGS.** The submitted test-only batch, the prior-batch control, the Phase 4 static guards, the inline syntax check, the test list, the full matrix, the stability run and rollback are independently reproduced. P5-B changes no shipped app, and the app identity is byte-identical to the P5-A final build. The spec is materially non-vacuous: independent temporary mutants are caught for theme persistence, sanitizer/checkbox policy, preview source validation, HTML sandbox containment and output scrolling. However, several binding rows are narrower than handoff section 6: S6-10 does not exercise inspector close/focus restore or newest-wins, S6-11 does not rule out a premature success toast, S6-12 does not cover CSS/large-plot preview sizing or the clamp boundary, and S6-13 does not test 768 px or assert that its CSS preview path actually rendered. The findings are test-coverage/evidence-honesty issues, not a current application defect.

**Gate G5 is NOT declared by this report.** The record and cycle log correctly leave G5 to the independent auditor. Only that auditor may declare G5 on independently reproduced evidence.

---

## 1. Reviewed submission and scope

- **Commit under review:** `4fecf2f`.
- **Commit file set (4 files, +584 lines):**
  - `tests/phase5-b-ui-states.spec.js` (new, 505 lines)
  - `tests/fixtures/phase5-large-plot.png` (new test-only fixture, 27,411 bytes)
  - `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` (section 2 appended)
  - `docs/remediation/Notebook_Studio_Cycle_Log.md` (one P5-B entry)
- **Application:** unchanged. The shipped file is still the P5-A final app,
  `scripts/notebook-studio.html`, blob `5ad13720832330c68b487f99c0192e77b4364bdf`.
- **Scope reviewed:** S6-08..S6-14, the test fixture and doubles, the P5-B evidence counts and row claims, and the prior-batch control.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md` section 8 and Gate G5;
  `docs/remediation/Notebook_Studio_Phase5_Handoff.md` sections 6 and 10; implementation record
  sections 1 and 2; the P5-B cycle-log entry; prior QA/audit reports. None was modified by this review.

---

## 2. Identity, diff confinement and invariants

Independently derived from git and the working tree before and after the test/mutant runs:

| Item | Value |
| --- | --- |
| HEAD | `4fecf2ffd1823e0830501ebbc9e003ec776b326d` |
| Parent | `4a9f9e0` |
| Branch / origin | `wp/phase1` / `origin/wp/phase1` = `07630d4` |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `5ad13720832330c68b487f99c0192e77b4364bdf` |
| App SHA-256 (CRLF working tree) | `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` |
| App bytes (CRLF working tree) | **254,087** |
| CRLF pairs / logical lines | **6,304 / 6,305** |
| P5-A control blob / CRLF SHA-256 | `5ad1372...` / `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` |
| P5-A control bytes / CRLF / lines | **254,087 / 6,304 / 6,305** |
| Large-plot fixture | PNG **1600 x 900**, **27,411** bytes, signature `89504e470d0a1a0a` |
| Plan git blob (`HEAD:notebook_studio_remediation_plan.md`) | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |
| Rollback baseline blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` (unchanged) |

**Diff confinement.** `git diff 4a9f9e0..4fecf2f -- scripts/notebook-studio.html` is empty (exit 0).
`git cat-file` confirms the app blob at both commits and at the P5-A final blob is the same
`5ad1372...`; the working tree has the recorded CRLF SHA-256, 254,087 bytes, 6,304 CRLF pairs and
6,305 lines. `git diff --name-status 4a9f9e0..4fecf2f` contains only the four P5-B files above. The
plan blob, rollback baseline blob, `docs/audit` tree and Phase 4 record/protocol are unchanged.

**Storage/schema/Bus/output-persistence/single-file invariants.** Because the shipped app is
byte-identical to the P5-A final build, P5-B introduces no storage-key, `SCHEMA_VERSION`, Studio Bus
v2, output-persistence or single-file/dependency change. The Phase 4 static guards (S5-28/S5-29/S5-30)
pass **6/6**, including the Phase 4 source/identity guards, and the full matrix exercises the Phase
1-4 persistence, Bus, export and containment rows. P5-B adds only a test spec and a test fixture; no
new `<script src>`, package, build step or second HTML file is added. Inline script syntax is
**207,019 chars**.

**No app hooks / skips.** The new spec has no `.skip`, `.only`, `test.fixme`, `waitForTimeout(` or
fixed test sleep. Its only timeout is the operational `test.setTimeout(120000)`. The doubles
(`window.__plotDouble`, `window.__install`, `window.__mdPwned`) are test-side API-boundary doubles,
not app hooks.

---

## 3. Method and independently reproduced evidence

Environment: Windows host, Node `v24.20.0`, Playwright `1.65.1`, Chromium and Firefox projects from
`playwright.config.js`. Commands were run from the repository root. P5-B and the control used the
spec's default workers; the full matrix used `--workers=3`; stability used `--repeat-each=5
--workers=4`; no auditor or other browser suite was running concurrently.

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 207,019 chars** |
| `npx playwright test tests/phase5-b-ui-states.spec.js --reporter=list` | **28/28 passed** (16.6 s), 7 rows x 2 origins x 2 browsers |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (590 ms) |
| P5-A final control via `NB_APP_PATH` (CRLF SHA-256 `AE964E5C...`) | **28/28 passed** (16.8 s); the override log was active on every worker |
| `npx playwright test --workers=3 --reporter=list` | **730/730 passed clean rerun** (9.1 min); first pass **724/730** was six Firefox environment-only failures, see below; all 28 P5-B rows passed in both passes |
| `npx playwright test tests/phase5-b-ui-states.spec.js --repeat-each=5 --workers=4 --reporter=list` | **140/140 passed** (1.3 min) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (4.6 s) |
| `npx playwright test --list` | **730 tests in 20 files** |
| `node --check tests/phase5-b-ui-states.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| `git diff 4a9f9e0..4fecf2f -- scripts/notebook-studio.html` | **empty** (exit 0) |

**Control extraction detail.** The P5-A final blob was extracted with
`git cat-file blob 5ad13720832330c68b487f99c0192e77b4364bdf` to
`%TEMP%\opencode\nb-p5a-final.html`. The raw blob is LF, 247,783 bytes; converting LF to CRLF
produced the expected **254,087-byte, SHA-256 `AE964E5C...`, 6,304-CRLF, 6,305-line** control. The
hash was verified before the control run. No other temp file was used.

No timeout or CDN/boot-noise result was counted as a pass. The first full pass was **724/730**: three Firefox 60 s CodeMirror boot timeouts (S5-03b `@file`/`@http` and S5-04c `@file`; no assertion executed) and three Firefox `fonts.gstatic.com` CORS console errors (S5-24a/S5-24b/S5-26; environment-only after the assertions). The two affected files reran **76/76** and the clean full rerun was **730/730**. Neither noisy attempt was counted as a pass, and no P5-B row failed in either full pass.

---

## 4. Test-strength analysis by row

No P5-B test is skipped, `.only`-ed, weakened or fixed-sleeped. The spec uses real UI actions
(`runCell`, `editCell`, double-click, Enter, export menu/download) and labeled doubles only at the
Pyodide/micropip/large-plot boundaries. The table below distinguishes what the row actually locks
from what handoff section 6 asks for.

| Row | Assessment |
| --- | --- |
| **S6-08** | Strong on theme persistence: dark -> light -> reload -> dark, `data-theme` and `np_theme`, body/editor colour change, edited content survives, workspace scroll is exactly preserved, and a focused tab remains focused. A temp copy with the `np_theme` write removed fails S6-08 2/2. **Gaps:** it does not assert status or output colours even though record section 2.3 says "editor/status/output colours"; the focus check is after a programmatic `btnThemeToggle.click()` that deliberately avoids focusing the button, and it checks only that some `.tab-item` is active, not the same tab. |
| **S6-09** | Strong and non-vacuous: heading, task text and code fences render; `input` is absent (checkbox policy); the image survives and its `onerror` attribute is gone; scripts are absent and `window.__mdPwned` is undefined; Mermaid/MathJax are not claimed; the editor collapses after render, returns on double-click, and a rerun/theme change stays sanitized. A temp sanitizer mutant that permits `input` fails S6-09 2/2. The `<script>`-execution check is partly inherent to `innerHTML`, but the direct script-count and `onerror`-attribute assertions make the sanitizer result meaningful. |
| **S6-10** | Partial. It opens the drawer, sees the empty state, refreshes to populated `alpha`/`beta` rows with type/preview, and checks preview colour differs from drawer background in both themes. **Missing:** no close click, no close-focus restore, and no newest-wins ordering (both snapshots have `delay: 0` and are requested sequentially). Temp mutants removing close-focus and the `mySeq` stale-snapshot guard each pass S6-10 2/2. The behaviour is covered elsewhere (P5-A S6-04 close/focus; P3-B S4-11 newest-wins), so this is a row-coverage gap, not an untested product behaviour. The colour-inequality check is also weaker than a contrast/readability assertion. |
| **S6-11** | Strong on empty, pending, success, failure and Enter: empty input makes no runtime call; hold leaves the button disabled and `Installing`; success toast appears only after `finish()`; rejection gives the failure toast, one or more logged errors and no success text; Enter uses the same path; the input stays focusable. **Gap:** there is no assertion that a success toast is absent *while* the install is held, so a premature success message is invisible to the row; a temp mutant that inserts a success toast before the await passes S6-11 2/2. The failure check is `errorCount > before`, not exactly one error. |
| **S6-12** | Meaningful on the HTML path: a 900 px div grows the real iframe, the 25,000 px message from the real frame is ignored, a top-window (wrong-source) message does not resize, string/NaN shapes are ignored, and host toolbar controls remain visible. S2-09 already pins the `[0, 20000]` boundary, `20001`, `-1`, `Infinity`, `'500'` and wrong-source cases, so the P5-B row adds a real-postMessage variant rather than new boundary coverage. **Gaps:** no CSS preview, no large plot inside the preview, no host-scroll metric, and the "clamp" wording is loose: the app rejects heights above 20,000 and leaves the iframe height unchanged; it does not clamp content to 20,000. |
| **S6-13** | Strong on the HTML containment path: hostile CSS/HTML cannot change the host background, hide the Save button or insert the marker; the HTML frame has no `allow-same-origin`; both themes keep the host usable; 360 px has no page overflow; the static export contains no live `<script>` and includes the HTML-preview-omitted note. A temp `allow-same-origin` mutant fails S6-13 2/2 (host background turns red). **Gaps:** no 768 px case, and the CSS cell is run without asserting `.css-preview-frame` exists, is scriptless, or applied the hostile style. A temp `executeCss` no-op mutant passes S6-13 2/2. Base CSS/HTML sandbox containment is covered by `phase2-qa-strengthening`; P5-A S6-07 covers 768 px layout, not hostile content at 768. |
| **S6-14** | Strong on long output and plot containment: 300 JS stdout lines make `.cell-output` scroll (`scrollHeight > clientHeight`, `overflow-y: auto/scroll`); a real 1600x900 PNG from the Pyodide double is loaded (`naturalWidth === 1600`) and its rendered/scroll width stays inside `.cell-output`; the page has no horizontal overflow; export contains a PNG data URI and no `<script>`. **Gaps:** the export assertion is shape-level (any PNG data URI, not necessarily the fixture) and the row does not test long output/plot at 360 px or assert an export note; "toolbar stays usable" is only the Run All button being visible. |

---

## 5. Prior-batch control and falsification mutants

**Control assessment: acceptable as a test-only lock, not as a behaviour-change discriminator.**
P5-B changes no shipped app, so the P5-A final app is expected to pass every new row; the record
states this explicitly. The 28/28 control therefore proves compatibility with the prior batch, not
that the rows are sensitive. Independent temp mutants supply the sensitivity evidence.

All mutants were applied to copies under `%TEMP%\opencode\p5b-mutants\` and run with `NB_APP_PATH`;
no tracked app/test file was edited. Each targeted row was run on Chromium for both `file://` and
loopback HTTP (2 tests). "Survivor" means the targeted row still passed.

| # | Temp mutation | Row | Observed | Interpretation |
| --- | --- | --- | --- | --- |
| a | Remove the `np_theme` write | S6-08 | 2 failed | caught at `after.stored` |
| b | Remove `input` from `FORBID_TAGS` | S6-09 | 2 failed | caught at `input` count 0 |
| c | Insert success toast before the awaited install | S6-11 | **2 passed** | **SURVIVOR** (QA-P5B-02) |
| d | Remove the preview source check | S6-12 | 2 failed | caught by the wrong-source message |
| e | Add `allow-same-origin` to the HTML sandbox | S6-13 | 2 failed | caught by host background change |
| f | Make `executeCss` emit no output block | S6-13 | **2 passed** | **SURVIVOR** (QA-P5B-03) |
| g | Remove inspector close-focus restore | S6-10 | **2 passed** | **SURVIVOR** (QA-P5B-01) |
| h | Remove the inspector `mySeq` stale-guard | S6-10 | **2 passed** | **SURVIVOR** (QA-P5B-01) |
| i | Remove the `.cell-output` max-height | S6-14 | 2 failed | caught by `scrollHeight > clientHeight` |

Five of nine mutants were caught, which is enough to show the spec is not generally vacuous. The four
survivors map directly to the coverage findings below. The app blob/SHA and clean tree were
re-verified after the mutant runs.

---

## 6. Findings

### QA-P5B-01 - Low - S6-10 does not exercise inspector close/focus restore or newest-wins

- **Evidence:** `tests/phase5-b-ui-states.spec.js:247-283` opens the drawer, asserts the empty state,
  refreshes once, asserts the `alpha`/`beta` rows, and checks preview colour differs from drawer
  background in both themes. It never clicks `#btnCloseVarInspector`, never checks
  `document.activeElement`, and uses snapshots with `delay: 0` back-to-back (lines 251-256), so no
  older snapshot can resolve after a newer one. Temp mutants removing the close-focus block
  (`scripts/notebook-studio.html:5004`) and the `mySeq` guard (app line 4942) each passed S6-10 2/2 on
  Chromium file:// and HTTP. Handoff section 6 S6-10 explicitly requires close, newest-wins and
  close-restores-focus.
- **Impact:** the P5-B row is narrower than its handoff binding. The missing behaviour is covered
  elsewhere (P5-A S6-04 close/focus, P3-B S4-11 newest-wins), so no current product behaviour is
  untested overall; the weakness is that S6-10 itself would not catch a regression in this area.
- **Recommendation:** add close-click and focus-restore assertions, use delayed overlapping snapshots
  as S4-11 does and assert the newest rows survive, and replace colour inequality with a contrast
  check (or state the readability scope).

### QA-P5B-02 - Medium - S6-11 does not assert the absence of a premature success toast

- **Evidence:** lines 300-310 set the double to `hold`, click Install, assert the button is disabled
  and says `Installing`, and assert the first runtime call is `goodpkg`; they do not inspect the toast
  before calling `window.__install.finish()`. A temp app copy that inserts
  `showToast('Package installed: ...')` before the awaited install resolves passed S6-11 2/2 on
  Chromium file:// and HTTP. Record section 2.3 says the success toast appears only after the install
  resolves, and row 2.4 claims "no false success"; the pending half is not enforced. The failure check
  is `errorCount > before`, while 2.3 says "one logged error", so multiple errors would also pass.
- **Impact:** a false success message during a pending (or eventually failing) install would not be
  caught by the P5-B row, which is the row's explicit honesty requirement.
- **Recommendation:** after entering the hold, assert the toast is not a success (for example, it is
  empty or retains the previous message), then resolve and assert success; on failure, assert exactly
  one new error and that its text names the package.

### QA-P5B-03 - Low - S6-13 omits 768 px and its CSS-preview path is vacuous

- **Evidence:** lines 421-432 loop light/dark themes and set only a 360x640 viewport; there is no
  768x1024 case. The CSS cell is run (line 411), but the test never asserts `.css-preview-frame`
  exists, has an empty/scriptless sandbox, or applied the hostile style inside the frame. A temp app
  copy with `executeCss` reduced to a no-op (`scripts/notebook-studio.html:4161-4165`) passed S6-13
  2/2 on Chromium file:// and HTTP. Handoff section 6 S6-13 requires hostile CSS/HTML containment
  under both themes and 360/768 widths. Base CSS/HTML sandbox containment is covered by
  `phase2-qa-strengthening` and P5-A S6-07 covers 768 px layout, but neither combines hostile content
  with the 768 px/theme case.
- **Impact:** a CSS-preview regression or a 768 px containment regression would not be caught by
  S6-13, and the CSS half of the row can pass without any CSS output. The HTML half is strong (the
  `allow-same-origin` mutant is caught).
- **Recommendation:** assert `.css-preview-frame` is visible with `sandbox=""`/no scripts and that the
  hostile rule applies only inside it; repeat host background, control visibility, sandbox attribute
  and page-overflow checks at 768x1024.

### QA-P5B-04 - Low - S6-12 covers HTML sizing but not CSS/large-plot previews or the clamp boundary

- **Evidence:** lines 340-389 use one HTML cell with a 900 px div; there is no CSS preview and no
  large image/plot inside a preview. The 25,000 px message is rejected (height unchanged), not
  clamped; the test comment says "clamped away (ignored)" and the commit message says "25,000 px
  clamp", while record 2.4 and the cycle log say ignored/rejection. Prior
  `tests/phase2-security.spec.js` S2-09 already pins `20001`, `-1`, `NaN`, `Infinity`,
  `'500'`, `20000`, `0` and wrong-source messages. The P5-B test checks only that toolbar buttons are
  visible, not host scroll width/height.
- **Impact:** the row's CSS/large-plot preview sizing and the no-host-scroll-break requirement are not
  locked; the "clamp" description is inaccurate for the tested reject/ignore behaviour.
- **Recommendation:** add a CSS companion preview and a large plot/image in the HTML preview; assert
  the cap boundary (`20000` accepted, `20001`/larger rejected) and host scroll metrics; use
  "reject/ignore above the cap" wording in the record and commit.

### QA-P5B-05 - Low - S6-08 does not test status/output colours; the record overstates it and focus is only programmatic

- **Evidence:** lines 137-166 read `body` background and `.CodeMirror` colour only; no status text or
  output element is read. Record section 2.3 says theme switching updates "editor/status/output
  colours"; row 2.4 narrows this to body/editor. The focus check follows a programmatic
  `document.getElementById('btnThemeToggle').click()`, which deliberately does not move focus to the
  button, and only checks that some `.tab-item` is active. The content/reload/`np_theme` assertions
  are strong and a no-persist mutant fails 2/2.
- **Impact:** status/output theme regressions and real-click focus semantics are outside the row,
  while the record wording is broader than the test. The theme persistence itself is not in doubt.
- **Recommendation:** assert status and output colours in both themes, define whether a real theme
  click is expected to retain the tab focus (and test that explicitly), and correct record section
  2.3 or narrow the row claim.

### QA-P5B-06 - Informational - S6-14 export is shape-level; narrow-width long output/plot and export notes are not asserted

- **Evidence:** lines 496-500 assert the export contains `data:image/png;base64,` and no `<script>`,
  but do not verify that the exported data URI is the 1600x900 fixture (length/hash/dimensions) or
  that an export note is present/absent. The long-output and plot checks run only at the default
  viewport; there is no 360 px case. S6-13 does check the HTML-preview omission note.
- **Impact:** a generic or placeholder PNG export could pass the S6-14 export check, and the
  "export notes remain honest" part of the row is only indirectly covered.
- **Recommendation:** decode the exported data URI and compare its dimensions/length or hash to the
  fixture, repeat the long-output/plot checks at 360 px, and assert the expected export note (or its
  intentional absence) for the plot-only export.

---

## 7. Evidence-honesty assessment

The submitted evidence counts are accurate:

- P5-B **28/28** and the prior-batch control **28/28** are reproduced. The control is honestly
  described in the record as an expected test-only lock, not as a behaviour-change discriminator.
- `--list` **730 tests in 20 files**, inline syntax **207,019 chars**, `node --check` and
  `git diff --check` clean, and the app diff empty are reproduced.
- The app identity (blob, CRLF SHA-256, bytes, CRLF pairs, lines) matches the P5-A final identity;
  the batch really is test-only.
- The record's limitations correctly state that the large plot and installer are labeled doubles,
  that no real matplotlib/micropip runtime is downloaded, that resize messages are synthesized from
  the real iframe, that task checkboxes are intentionally stripped, and that theme scroll coverage is
  scoped to `.workspace`. No false offline-compatibility claim is made.

The record/commit wording is broader than the tests in three narrow points, all captured above:

1. Section 2.3 says "editor/status/output colours"; S6-08 reads body and editor only
   (QA-P5B-05).
2. Section 2.3 says failure logs "one logged error"; the test only requires more errors than before
   (QA-P5B-02).
3. The commit message says "25,000 px clamp" (and the test comment says "clamped away"), while the
   test and app reject/ignore heights above 20,000 and leave the previous height unchanged; record
   2.4 says ignored (QA-P5B-04).

Section 2.4 is more careful than section 2.3 on S6-10, S6-12 and S6-13: it records only what the
test actually does (empty/populated; HTML preview; themes and 360 px). Those narrow rows are still
short of the handoff's binding assertions, which is a coverage finding, not a false evidence count.

---

## 8. Residual risks and limitations

- **Doubles, not real runtimes.** The large plot is a real PNG supplied through a labeled Pyodide
  double; the installer is a labeled micropip/Pyodide double. No real matplotlib/micropip download
  or OS package resolution is exercised. This is stated in the record.
- **Browser matrix.** Chromium and Firefox on `file://` and loopback HTTP are the tested matrix.
  WebKit, real OS pickers/permissions and true CDN-denied operation remain outside it.
- **DOM-level containment.** The sandbox/attribute/behaviour checks are meaningful, but no real
  browser-engine fuzzing or arbitrary user-content rendering is performed. The CSS path in S6-13 is
  not asserted to have rendered (QA-P5B-03).
- **Row coverage.** S6-10 close/newest, S6-11 premature success, S6-12 CSS/large-plot/clamp boundary,
  S6-13 768/CSS path and S6-08 status/output/focus scope are the residual test-strength gaps. The
  corresponding behaviours are partly covered by P5-A S6-04/S6-07, P3-B S4-11 and
  `phase2-security`/`phase2-qa-strengthening`, so this review does not claim a current product defect.
- **Environment noise.** The first full pass hit the documented Firefox CDN/boot flake class (three
  60 s CodeMirror boot timeouts and three `fonts.gstatic.com` CORS console errors); the affected files
  reran **76/76** and the clean full rerun was **730/730**. No P5-B row failed in either pass. This is
  environment timing, not a weakened assertion.
- **No app change.** The shipped app is byte-identical to the P5-A final build; no application defect
  is claimed or reviewed here.

---

## 9. Gate G5 status

**Gate G5: NOT DECLARED.** This report reviews only P5-B. The Phase 5 record and cycle log also leave
G5 to the independent auditor. The batch is test-only and the app identity is unchanged; the matrix
is green, but the row-coverage findings above should be fixed or explicitly narrowed before the
auditor treats P5-B as fully closed. Only the independent auditor may declare G5.

---

## 10. Verdict and attestation

**P5-B QA/QC verdict: PASS WITH FINDINGS.**

The P5-B submission is materially correct and honestly labelled: it adds a substantive UI-state
matrix, changes no shipped app, reproduces every submitted evidence count, and the prior-batch
control is a legitimate test-only lock. Independent mutants confirm that the core rows are not
vacuous. The findings are coverage/evidence-honesty gaps, not a false test pass or a current
application defect. **Should fix or explicitly narrow before the auditor:** QA-P5B-02 (premature
success toast), QA-P5B-01 (S6-10 close/newest), QA-P5B-03 (S6-13 768/CSS path) and QA-P5B-04 (S6-12
CSS/large-plot/clamp). QA-P5B-05 and QA-P5B-06 are lower-priority wording/coverage items.

Attestation:

- App blob/SHA-256/bytes/CRLF/line identity and the P5-A control identity as stated in section 2,
  verified before and after the runs; the app diff from the P5-A final build is empty.
- P5-B 28/28; prior-batch control 28/28; Phase 4 static guards 6/6; full matrix, stability and
  rollback as recorded in section 3; `--list` 730 tests in 20 files; inline 207,019 chars; spec parse
  OK; `git diff --check` clean.
- No test was weakened, skipped, deleted or relaxed; no fixed sleep was used on the P5-B path; the
  only repository change from this review is this report.
- No prior QA/audit report, Phase 4 record, plan, rollback fixture or application/test/fixture file
  was modified. All mutants were temp copies run through `NB_APP_PATH`; the working tree stayed
  clean.
- Gate G5 is **not** declared by this report.

---

## Addendum (2026-12-05): QA-P5B-01..06 remediation verification on `e66b1b8`

Reviewed remediation HEAD **`e66b1b8b9c06b492293bd31531e7b211d45a52e4`** ("P5-B QA remediation:
strengthen inspector, installer, preview, containment and output rows"), parent `3d90ed2` (this QA
report), base batch `4fecf2f`. The commit touches `tests/phase5-b-ui-states.spec.js` (+100/-3 lines),
the Phase 5 implementation record section 2.7, and the cycle log. The shipped app is **unchanged**:
`git diff 3d90ed2..e66b1b8 -- scripts/notebook-studio.html` is empty; blob
`5ad13720832330c68b487f99c0192e77b4364bdf`, SHA-256
`AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246`, 254,087 bytes / 6,304 CRLF /
6,305 lines. The working tree was clean before the review; the only repository change from this
review is this addendum.

### A.1 Independently reproduced commands

| Command | Result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK (207,019 chars)** |
| `npx playwright test tests/phase5-b-ui-states.spec.js --reporter=list` | **28/28 passed** (17.9 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (1.1 s) |
| P5-A control via `NB_APP_PATH`, SHA-256 `AE964E5C...` | **28/28 passed** (17.6 s) |
| `npx playwright test tests/phase5-b-ui-states.spec.js --repeat-each=5 --workers=4 --reporter=list` | **140/140 passed** (1.3 min) |
| `npx playwright test --workers=2 --reporter=list` | **730/730 passed** (13.2 min), clean isolated rerun |
| `npx playwright test --list` | **730 tests in 20 files** |
| `node --check tests/phase5-b-ui-states.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| `git diff 3d90ed2..e66b1b8 -- scripts/notebook-studio.html` | **empty** (exit 0) |

The control hash, app identity and 28/28 control result match the batch report. No timeout or
CDN/boot-noise result was counted as a pass. One earlier full-matrix attempt was discarded as invalid
because mutant suites were still running concurrently; the isolated clean rerun was **730/730**
(13.2 min) with no failures. Rollback was not run as a separate spec in this review; its two tests
passed inside the full matrix.

### A.2 Falsification of the new assertions

Temp mutants were written under `%TEMP%\opencode\p5b-remediation-mutants\` and run through
`NB_APP_PATH`; no tracked app/test file was edited. Each targeted row ran on Chromium for `file://`
and HTTP (2 tests).

| Finding | Temp mutation | Observed | Interpretation |
| --- | --- | --- | --- |
| QA-P5B-01 | Remove the inspector close-focus restore | 2 failed | close/focus assertion is genuine |
| QA-P5B-01 | Remove the inspector `mySeq` stale-snapshot guard | **2 passed** | newest-wins is still not discriminating |
| QA-P5B-02 | Emit success toast before the awaited install (before `getPyodide`) | **2 passed** | test sees the engine-ready toast, not the premature success |
| QA-P5B-02 | Emit success toast after `getPyodide`, before install resolves | 2 failed | the point-in-time assertion catches this case |
| QA-P5B-02 | Log a second distinct error on failure | 2 failed | the exactly-one-error assertion is genuine |
| QA-P5B-03 | Make `executeCss` emit no output block | 2 failed | CSS-preview path is now genuine |
| QA-P5B-04 | Remove the 20,000 px upper bound | **2 passed** | 20,001 px is masked by the 3 px resize deadband |

The S6-12 20,001 assertion is satisfied without the cap because the app only applies a resize when
`Math.abs(currentHeight - targetHeight) > 3`; 20,001 versus a current 20,000 differs by 1, so the
height stays unchanged even when the cap is removed. The test therefore does not distinguish the
cap from the deadband. S6-13 proves the CSS preview scriptless through `srcdoc`/zero scripts and
body isolation; it still does not directly assert the iframe's empty `sandbox` attribute (the base
sandbox is covered by `phase2-qa-strengthening`).

### A.3 Finding status

| Finding | Status | Evidence |
| --- | --- | --- |
| **QA-P5B-01** | **OPEN (partially closed)** | Close-click and focus restore are fixed and a mutant removing the focus line fails S6-10 2/2. Newest-wins is not verified by this row: removing `if (mySeq !== inspectorSeq) return;` still passes S6-10 2/2, because the test only asserts the final fast rows and never records that the older slow snapshot was discarded. (S4-11 still covers the behaviour elsewhere.) |
| **QA-P5B-02** | **OPEN (partially closed)** | The new not-success assertion catches a toast emitted after `getPyodide`, but a success toast emitted before the awaited runtime load is overwritten by the app's "Python WebAssembly engine ready!" toast and the test passes 2/2. The test does not observe toast history or hold the runtime load. Exactly one new error is now asserted. |
| **QA-P5B-03** | **CLOSED** | The real `.css-preview-frame` is resolved; its body background is asserted red only inside the frame; zero scripts are asserted; 768x1024 is added. A CSS no-op mutant now fails S6-13 2/2. |
| **QA-P5B-04** | **OPEN (partially closed)** | The CSS preview (fixed 180 px, scriptless) and host-scroll checks are present, and the record wording is corrected to ignored/unchanged. The 20,000/20,001 boundary is not discriminating: removing the upper bound still passes S6-12 2/2 because of the 3 px deadband. (S2-09 still covers the range directly.) |
| **QA-P5B-05** | **CLOSED** | S6-08 now measures `#saveStatusText` colour and asserts it changes; record section 2.3 says body/editor/status colours and no longer claims output colours. Section 2.4's S6-08 row still says body/editor (an understatement, not a false claim). |
| **QA-P5B-06** | **CLOSED** | S6-14 asserts the fixture base64 prefix in the exported HTML and repeats long-output/plot containment at 360 px; the spec passes both origins and browsers. |

### A.4 Amended verdict and attestation

**P5-B QA/QC verdict after remediation: PASS WITH FINDINGS.** The required P5-B matrix, static
guards, control, stability, inline syntax, list and diff checks are green, the app is unchanged, and
QA-P5B-03/05/06 are genuinely closed. QA-P5B-01 (newest-wins), QA-P5B-02 (pre-runtime toast) and
QA-P5B-04 (20,001 boundary) remain open in part because their new assertions pass on the
corresponding mutants; these are test-strength residuals, not current app defects. The report does
not declare Gate G5.

Attestation:

- App identity unchanged: blob `5ad1372...`, SHA-256 `AE964E5C...`, 254,087 bytes / 6,304 CRLF /
  6,305 lines; `git diff 3d90ed2..e66b1b8 -- scripts/notebook-studio.html` empty.
- P5-B 28/28; control 28/28; Phase 4 guards 6/6; stability 140/140; inline 207,019 chars; `--list`
  730 tests in 20 files; spec parse and `git diff --check` clean; full matrix as stated in A.1.
- No test was weakened, skipped, deleted or relaxed; no fixed sleeps were added. All mutants were
  temp copies and are removed; the only repository change from this review is this addendum.
- Gate G5 is **not** declared by this report.

---

## Addendum 2 (2026-12-05): final QA-P5B-01/02/04 closure and S6-13 sandbox on `1ef5616`

Reviewed final follow-up HEAD **`1ef5616dbfb2e34c47bcc88a2065d9aa4e23920f`** ("P5-B QA
follow-up: mutant-strength newest-wins, runtime-hold and boundary checks"), parent `035f3f8` (the
second QA report), base `4fecf2f`. The commit changes only `tests/phase5-b-ui-states.spec.js`
(+53/-10), record sections 2.4/2.7, and the cycle log. The shipped app remains unchanged: blob
`5ad13720832330c68b487f99c0192e77b4364bdf`, SHA-256
`AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246`, 254,087 bytes / 6,304 CRLF /
6,305 lines. `git diff 035f3f8..1ef5616 -- scripts/notebook-studio.html` is empty. All temp mutants
are under `%TEMP%` and were removed; the only repository change from this review is this addendum.

### B.1 Independently reproduced results

| Command | Result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK (207,019 chars)** |
| `npx playwright test tests/phase5-b-ui-states.spec.js --reporter=list` | **28/28 passed** (17.2 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (1.3 s) |
| P5-A control via `NB_APP_PATH`, SHA-256 `AE964E5C...` | **28/28 passed** (17.0 s) |
| Stability `--repeat-each=5 --workers=4` | **140/140 passed** (1.3 min) |
| `npx playwright test --workers=2 --reporter=list` | **730/730 passed** (13.6 min), clean first pass |
| `npx playwright test --list` | **730 tests in 20 files** |
| `node --check tests/phase5-b-ui-states.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| `git diff 035f3f8..1ef5616 -- scripts/notebook-studio.html` | **empty** (exit 0) |

No timeout, CDN error or other environment-only result occurred in the full run; rollback's two
tests passed inside the full matrix. No result was counted as a pass without an executed assertion.

### B.2 Mutant verification

Temp app copies were run through `NB_APP_PATH` on Chromium for `file://` and HTTP (2 tests per row),
and removed afterwards.

| Finding | Temp mutation | Observed | Interpretation |
| --- | --- | --- | --- |
| QA-P5B-01 | Remove `if (mySeq !== inspectorSeq) return;` | **2 failed** at the slow-row MutationObserver assertion | newest-wins is now discriminating |
| QA-P5B-02 | Emit success toast before awaiting `getPyodide` | **2 failed** at the held-load no-success assertion | pre-runtime false success is now caught |
| QA-P5B-02 | Log a second distinct error on failure | **2 failed** at `errorsBefore + 1` | exactly-one-error remains pinned |
| QA-P5B-04 | Remove `height > 20000` | **2 failed** at 20,100 px (height became 20,100) | the boundary is now outside the deadband |
| QA-P5B-03 | Change the CSS iframe sandbox to `allow-scripts` | **2 failed** at the no-`allow-*` assertion | allow-less sandbox assertion is genuine |

### B.3 S6-13 sandbox wording

The test now asserts the CSS iframe's `sandbox` attribute is non-null and contains no `allow-*`
token; the shipped value is `sandbox=""`, and the `allow-scripts` mutant fails 2/2. This is an
**allow-less** assertion, not a strict `sandbox === ""` assertion. Record section 2.7 says "empty
(no `allow-*`) sandbox", which is accurate for the shipped value but slightly broader than the test
condition; an unknown non-allow token would pass. This is informational wording only—the security
property (no sandbox capability) is tested—and does not reopen QA-P5B-03. If exact emptiness is
wanted, assert `sandbox === ''` or change the record wording to "allow-less".

### B.4 Final finding status

| Finding | Status | Verification |
| --- | --- | --- |
| **QA-P5B-01** | **CLOSED** | MutationObserver records every inspector render; removing the `mySeq` guard fails S6-10 2/2, while the guarded fast-row and close/focus path passes. |
| **QA-P5B-02** | **CLOSED** | Held `loadPyodide` plus held micropip; the pre-load premature-success mutant and the double-error mutant each fail 2/2; the post-load held-install assertion remains in the same row. |
| **QA-P5B-03** | **CLOSED** | CSS iframe body hostile background, zero scripts and no `allow-*` sandbox; `executeCss` no-op and `allow-scripts` mutants fail 2/2. See the informational empty-vs-allow-less wording note. |
| **QA-P5B-04** | **CLOSED** | 20,000 accepted / 20,100 rejected through the real ResizeObserver; removing the upper bound fails 2/2. CSS preview and host-scroll checks remain. |
| **QA-P5B-05** | **CLOSED** | Status colour measured; record §2.3 narrowed to body/editor/status. |
| **QA-P5B-06** | **CLOSED** | Fixture base64 prefix and 360 px containment asserted. |

### B.5 Final verdict and attestation

**P5-B QA/QC final verdict: PASS.** All QA-P5B-01..06 findings are closed. The final spec passes
28/28 on both origins and browsers, the prior-batch control passes 28/28, the Phase 4 guards pass
6/6, stability passes 140/140, the full matrix passes 730/730 at `--workers=2`, `--list` is 730 tests
in 20 files, inline syntax is 207,019 chars, and the spec parse and diff checks are clean. The app is
byte-identical to the P5-A final build and no application defect is claimed. The only residual is the
informational S6-13 "empty" vs "allow-less" wording note in B.3.

Attestation:

- App identity unchanged: blob `5ad1372...`, SHA-256 `AE964E5C...`, 254,087 bytes / 6,304 CRLF /
  6,305 lines; app diff empty.
- No test was weakened, skipped, deleted or relaxed; no fixed sleep was added. All mutants were temp
  copies and were removed.
- This review modified no prior report, plan, record or fixture; the only repository change from
  this review is this addendum.
- Gate G5 is **not** declared by this report.
