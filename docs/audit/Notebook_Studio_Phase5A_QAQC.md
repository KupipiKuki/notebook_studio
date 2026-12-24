# Notebook Studio - Phase 5 P5-A independent QA/QC report

**Scope:** P5-A accessibility and focus (S6-01..S6-07): `tests/phase5-a-accessibility.spec.js`, the application changes against the G4 app, the Phase 4 `S5-29` phase-boundary relocation, the P5-A evidence in `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` section 1, and the P5-A cycle-log entry. No P5-B..P5-E behavior is assessed here.

Reviewer: independent QA/QC (spawned reviewer; not the P5-A coder and not the Phase 5 auditor). Date: 2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD **`6695ea6b3bd30e226a629239ea8b16f638e9423b`** ("P5-A: accessibility, focus model, live regions, contrast and narrow layouts (S6-01..S6-07)") on top of `a6f0d8a` (Phase 5 handoff); `origin/wp/phase1` is `07630d4`. The working tree was clean at the start and after every run; the only repository change made by this review is this report.

**P5-A QA/QC verdict: PASS WITH FINDINGS.** The submitted P5-A matrix, G4 negative control, full matrix, stability, rollback, list and inline checks are independently reproduced and green. The findings below are test-coverage/evidence-honesty issues, not a failure of any submitted test command. **QA-P5A-01..04 should be fixed or explicitly narrowed before the auditor**; QA-P5A-05..07 are informational. The contrast finding is the most important: the submitted spec measures the CodeMirror container, not the actual syntax-token text, and several visible code token colours are below AA.

**Gate G5 is NOT declared by this report.** The record and cycle log leave G5 to the independent auditor. Only that auditor may declare G5 on independently reproduced evidence; this report does not do so.

---

## 1. Reviewed submission, identity and scope

| Item | Value |
| --- | --- |
| HEAD | `6695ea6b3bd30e226a629239ea8b16f638e9423b` |
| Parent | `a6f0d8a3ec07cbbd1c79dfef4acded5dbc1a3a77` (Phase 5 handoff) |
| Branch / origin | `wp/phase1` / `origin/wp/phase1` = `07630d4d74e5d75fd0847c122e4bd7a5cc389f2c` |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `01fc7ae477dfa5fc2736f198515f94693ac6791f` |
| App SHA-256 (CRLF working tree) | `F26B38AF53AC238A45EC71F78D7A7B095645A9923DD88F200EC41F1A9B68AFDE` |
| App bytes (CRLF working tree) | **253,701** |
| CRLF pairs / logical lines | **6,296 / 6,297** |
| G4 control SHA-256 / bytes | `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` / **241,891** |
| G4 control CRLF / lines | **6,047 / 6,048** |
| Plan git blob (`HEAD:notebook_studio_remediation_plan.md`) | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |

**Commit file set (6 files):** `scripts/notebook-studio.html`, `tests/phase5-a-accessibility.spec.js` (new), `tests/phase4-f-static-guards.spec.js` (S5-29 pin), `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` (new), `docs/remediation/Notebook_Studio_Phase5_Handoff.md` (Addendum A), and `docs/remediation/Notebook_Studio_Cycle_Log.md` (P5-A entry).

**Diff confinement and untouched documents.** `git diff --name-status a6f0d8a..HEAD -- docs/audit docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md docs/remediation/Notebook_Studio_Phase4_Handoff.md docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md tests/fixtures/rollback-baseline.html` is empty: no prior QA/audit report, Phase 4 record, Phase 4 protocol, plan, or rollback fixture was modified. The plan blob is still `9941b6ba...`. The app at `a6f0d8a` is the G4 blob `f14f598a...`, so `git diff a6f0d8a..HEAD -- scripts/notebook-studio.html` is the complete P5-A app diff.

**Negative control identity.** The control at `C:\Users\jmc53\AppData\Local\Temp\opencode\notebook-studio-g4.html` was hash-verified before the run: SHA-256 `7733AD4A...`, 241,891 bytes, 6,047 CRLF pairs, 6,048 lines. It is the byte-exact G4 app, not the unrelated `pre-p4e` file present in the environment.

---

## 2. Method and independently reproduced evidence

Environment: Windows host, Node `v24.20.0`, Playwright `1.65.1`, Chromium and Firefox projects from `playwright.config.js` (the two-browser matrix). All commands were run from the repository root; no app/test file was modified. The P5-A spec uses 10 workers by default; the full matrix and stability runs used `--workers=4` to match the record.

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 206,633 chars** |
| `npx playwright test tests/phase5-a-accessibility.spec.js --reporter=list` | **28/28 passed** (14.4 s). 7 rows x 2 origins x 2 browsers. |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (0.7 s). S5-29 passes with the frozen G4 pin. |
| G4 control: `$env:NB_APP_PATH=<g4>; npx playwright test tests/phase5-a-accessibility.spec.js --reporter=list` | **28/28 failed**, every row on every browser/origin. No timeout was accepted as a pass. |
| `npx playwright test --workers=4 --reporter=line` | **698/698 passed** (7.6 min), clean first pass; no Firefox boot timeout and no CDN/CORS noise. |
| `npx playwright test tests/phase5-a-accessibility.spec.js --repeat-each=5 --workers=4 --reporter=line` | **140/140 passed** (1.3 min). |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=line` | **2/2 passed** (6.7 s). |
| `npx playwright test --list` | **698 tests in 19 files**; P5-A contributes 28. |
| `node --check tests/phase5-a-accessibility.spec.js` | **OK** |
| `git diff --check` | **clean** |
| `git status -sb` | clean; only ahead of origin by the two Phase 5 commits. |

The first attempt at each required command was green. Unlike the record's intermediate 694/698 attempt, this review did not observe a `fonts.gstatic.com` CORS failure, a CodeMirror boot timeout, or any other environment-only failure; the results above are actual assertion runs.

**G4 control failure detail (representative, not a summary pass):** S6-01 failed on the first empty toolbar name; S6-02 on missing `aria-selected`; S6-03 on missing dialog role; S6-04 on missing drawer `role=region`; S6-05 on missing `role=status`; S6-06 on dark `#btnSaveNotebook` at **4.47:1**; S6-07 on `.app-header` `flex-wrap` being `nowrap` at 360 px. All 28 failures were assertion failures, not timeouts.

---

## 3. Test-strength analysis by binding row

No P5-A test is skipped, `.only`-ed, fixed-sleeped, or weakened. The spec has no `.skip(`, `.only(`, `test.fixme`, `waitForTimeout(` or `setTimeout` sleep; the only timeout is the operational `test.setTimeout(120000)`. The helpers it uses (`seedStorage`, `waitForApp`, `editCell`, `getCellContent`, `runCell`, `errorCount`) contain no fixed wait on the P5-A paths. The S6-02 focus race is handled with `await expect(tab).toBeFocused()` after the `requestAnimationFrame`, not a sleep; the 140/140 stability run supports that.

| Row | Assessment |
| --- | --- |
| **S6-01** | Meaningful and non-vacuous: it asserts names for the header toolbar, tabs, tab-close real buttons, cell actions, language selects, menu items, status toggle, drawer close buttons and palette input; it requires at least one icon-only control and checks it has `aria-label`; it checks no positive `tabindex`; every check fails on the G4 control. **Gap:** the no-duplicate-name rule is applied only to the header toolbar and cell-action sets, not tabs, export menu items or drawer close names; the error-log row copy/dismiss icon buttons are outside the selector set and have only `title` plus emoji text (finding QA-P5A-03). |
| **S6-02** | Strong. It checks `tablist`/`tab`, initial `aria-selected`, exactly one roving `tabindex=0`, ArrowRight focus without activation, Enter activation, roving-tabindex handover, ArrowLeft, content preservation, Home/End focus and Space activation. The G4 control fails. No fixed sleep; the post-activation focus expectation closes the race. |
| **S6-03** | Strong on the main contract: role `dialog`, `aria-modal`, non-empty label, input focused, Tab/Shift+Tab trap (the input is the only focusable control), ArrowDown `aria-activedescendant`/`aria-selected`, Esc close and opener restore, overlay close and opener restore. **Gaps:** Ctrl+K is implemented but not tested; focus restore is only checked back to `#btnCommandPalette`, not to an editor/other control that opened the palette. G4 has no dialog at all and fails immediately. |
| **S6-04** | Strong on drawer semantics and focus: both drawers are labelled regions, start `aria-hidden=true`/`inert`, expose `aria-expanded` toggles, open/close, Esc and close-button paths hide and restore focus; a real runtime error populates the error log. Inspector title contrast is checked in both themes; the G4 control fails on missing role. The full drawer contents are not re-read in both themes, but S6-06 measures the error-log rows in both themes. |
| **S6-05** | Meaningful on toast and error count: toast/save/Python/error elements have `role=status` and `aria-live=polite`; the toast is triggered by the real width-toggle click without moving focus from a focused button; a real JavaScript error updates the visible error count. G4 fails on the missing roles. **Gap:** save-status and Python-banner text changes are only attribute-checked, not exercised. |
| **S6-06** | The submitted fixed set is arithmetically honest and green in both themes, including the gradient endpoint check; G4 fails on dark Save at 4.47. **Scope gap:** the fixed set measures `.CodeMirror` (the container's inherited `--text-primary`), not actual syntax-token spans. Visible syntax text is code text, and several tokens fail AA (finding QA-P5A-01). |
| **S6-07** | The overflow assertion is meaningful: despite the pre-existing `html, body { overflow: hidden; }`, a temporary app copy with `.app-header { min-width: 1400px }` failed at **1040 px** horizontal overflow, so `scrollWidth` is not masked by the hidden overflow. Header wrap, computed tab-bar `overflow-x`, run focus/box and copy focus/box are checked at both widths; G4 fails on `nowrap`. **Gap:** the binding row also requires the **close** action; no `.tab-close` focus/box/click check exists, and a temporary copy with `.tab-close { display: none !important; }` passed S6-07 2/2. Toolbar wrap and actual tab scrolling are inferred from computed style, not exercised (finding QA-P5A-02). |

---

## 4. Contrast verification

The independent Chromium probe used the same computed-style algorithm as the spec (alpha blending up the background chain, `:focus`/theme transitions frozen, both themes, file://) on the candidate with a real JavaScript error open. Values are foreground/background contrast ratios:

| Selector | Dark | Light |
| --- | ---: | ---: |
| `body` | 18.33 | 17.06 |
| `#saveStatusText` | 6.92 | 5.54 |
| `#btnNewNotebook` | 13.98 | 16.30 |
| `#btnSaveNotebook` | **4.58** | 6.29 |
| `.cell-prompt` | 5.71 | 5.05 |
| `.cell-run-btn` | 8.90 | 6.29 |
| `.CodeMirror` | 16.96 | 17.85 |
| `.output-error` | 6.53 | 5.58 |
| `.error-log-msg` | 13.98 | 16.30 |
| `.error-log-time` | 5.71 | 5.05 |
| `.error-log-tag` | 6.53 | 5.93 |
| `.error-log-badge` | 4.62 | 4.89 |

**Gradient endpoint check:** the spec reads `--accent-gradient`, extracts the hex endpoints, and tests white text against each. Dark: `#6264ef` = **4.577:1**, `#0e7490` = **5.358:1**. Light: `#4f46e5` = **6.288:1**, `#0e7490` = **5.358:1**. All endpoints are >= 4.5. The dark primary button (4.58), dark error badge (4.62) and dark gradient start (4.577) have only about 0.08-0.12 of margin above the threshold; they pass, but future token drift has little room (finding QA-P5A-07).

**The measured set is not the same as "all code text."** The spec's `CONTRAST_SELECTORS` contains `.CodeMirror` but no `.cm-*` syntax token. The container's computed colour is `--text-primary`; it does not represent keyword/comment/string/number colours. Independent computed-token ratios against the editor backgrounds:

| Theme / token | Colour | Ratio | AA normal text |
| --- | --- | ---: | --- |
| dark `.cm-comment` | `#64748b` on `#111827` | **3.73** | fails |
| dark `.cm-keyword` | `#f472b6` on `#111827` | 6.70 | pass |
| light `.cm-comment` | `#94a3b8` on `#ffffff` | **2.56** | fails |
| light `.cm-number` | `#d97706` on `#ffffff` | **3.19** | fails |
| light `.cm-def` / `.cm-attribute` | `#0284c7` on `#ffffff` | **4.10** | fails |
| light `.cm-property` | `#0891b2` on `#ffffff` | **3.68** | fails |
| light `.cm-string` | `#059669` on `#ffffff` | **3.77** | fails |
| light `.cm-keyword` | `#9333ea` on `#ffffff` | 5.38 | pass |

A browser probe confirmed the actual computed `.cm-comment` colours and the 13 px normal-text size (dark 3.73, light 2.56); the other token rows are the app's exact CSS colours on the editor backgrounds. This is a real, visible code-text contrast gap, not a rounding artefact. It is inherited from G4 rather than introduced by P5-A, but P5-A is the accessibility pass and the record's "CodeMirror text" claim is narrower than the handoff's "code text" wording.

**Limits of this verification:** the spec (and this probe) is a tested subset, not a full WCAG 2.2 conformance claim. No axe or other a11y package is used; no screen reader/real assistive technology was run; gradients are checked at their endpoint colours, not every interpolated pixel; user-preview content inside sandboxed iframes is out of scope. The record states these limits, but the code-token gap above is not stated narrowly enough.

---

## 5. Phase 4 S5-29 relocation assessment

The change from live-app identity to frozen G4 constants is a **legitimate phase-boundary relocation, not an unjustified relaxation**:

- The Phase 4 record's section 6.4 is a historical final-package table. Once Phase 5 legitimately changes `scripts/notebook-studio.html`, comparing that table to the live app would make a correct historical record fail for the wrong reason. The guard still pins the exact G4 blob, SHA-256, bytes, CRLF pairs and lines in the table, so a corrupted historical row is still caught.
- Handoff Addendum A explicitly records the relocation and promises live-app identity to the P5-E static guard (S6-21/S6-22); the Phase 5 record section 1.4 records it again. The G4 negative control and the 698-test regression matrix independently confirm that the live app is not a false or reverted build.
- The relocation does not weaken any behavior test. It removes one redundant live-app identity comparison from a Phase 4 guard whose historical subject is frozen.

**Residual:** until P5-E adds the live identity guard, no committed static test pins the live app's blob/SHA/bytes/CRLF/lines. An accidental app change that still passes the full behavior matrix would not be caught by S5-29. This is a phase-boundary risk, not a P5-A defect; P5-E must implement S6-21/S6-22 (finding QA-P5A-06, informational).

---

## 6. Application change review against G4

The diff `a6f0d8a..HEAD -- scripts/notebook-studio.html` is confined to accessibility/UI code and CSS:

- **Storage/schema/Bus/output persistence unchanged.** The diff contains no change to `STATE_KEY`, `RECOVERY_KEY`, `SCHEMA_VERSION`, `schemaVersion`, `gemini_studio_*`, `BroadcastChannel`, `toPersistedCell`, `buildNotebookDocument`, or any output-persistence path. The frozen `SCHEMA_VERSION = 1`, the storage key set, the Studio Bus v2 contract and the no-output-persistence rule are inherited from G4. The Phase 4 guards and full matrix (including the Phase 1/2/3/4 persistence, Bus, export and containment rows) pass.
- **Single file / no new dependency.** The commit adds only inline CSS/markup/JS and a test file. The CDN list/versions are unchanged (CodeMirror 5.65.16, js-yaml 4.1.0, marked 12.0.2, DOMPurify 3.5.1, Pyodide 0.25.1, sql.js 1.10.3); no `<script src>`, `@import`, package or build step was added. Inline syntax is OK at 206,633 chars.
- **No accidental behavior regression observed.** The tab close control is still a `.tab-close` element inside `.tab-item`, so existing click selectors continue to work; the full matrix exercises tab close, rename, export menu, palette commands, theme/width toggles, drawers and cell actions. `#btnAddTab` remains named. The export menu now closes through one helper and restores focus on Esc; `aria-expanded` stays in sync. The global Escape handler deliberately returns when the palette/export control has already handled Escape, and only closes drawers when they are open, so it does not steal focus from the editor in the normal case. Drawer toggles early-return when already in the requested state, avoiding duplicate focus moves. The theme label and `aria-pressed`/`aria-expanded` states update with the controls.
- **Responsive rules.** The `@media (max-width: 900px)`/`(max-width: 600px)` rules wrap the header/toolbar/status regions and keep the tab bar's own horizontal scroll. The 600 px rule hides `.statusbar-right`; that is a layout/status-visibility trade-off, not a Page 5-A row failure, and it is recorded as a residual. The pre-existing `html, body { overflow: hidden; }` is not a test escape hatch: the independent wide-header mutant produced a 1040 px overflow failure.
- **Token changes.** Light muted/danger/success/warning/tags and dark accent/accent-ink/gradient endpoints changed; measured values are in section 4. The dark accent token raised the primary-button ratio from G4's 4.47 to 4.58. No layout redesign was introduced.

**No app behavior defect is claimed by this review.** The two accessibility gaps that remain are the unmeasured code-token contrast (QA-P5A-01) and the S6-07 close-action coverage (QA-P5A-02), plus the S6-01 duplicate/name coverage (QA-P5A-03).

---

## 7. Findings

### QA-P5A-01 - Medium - S6-06 measures the editor container, not syntax-token text; visible code comments and several light-theme tokens fail AA

- **Evidence:** `tests/phase5-a-accessibility.spec.js` lines 16-29 include `.CodeMirror` but no `.cm-*` selector. The container's computed colour is `--text-primary` (16.96:1 dark / 17.85:1 light), not the syntax colours. Independent probing with a `// comment` cell measured `.cm-comment` at **3.73:1 dark** (`#64748b` on `#111827`) and **2.56:1 light** (`#94a3b8` on `#ffffff`), both 13 px normal text. Exact CSS-token ratios also put light `.cm-number` at **3.19**, `.cm-def`/`.cm-attribute` at **4.10**, `.cm-property` at **3.68**, `.cm-string` at **3.77**, and dark `.cm-comment` at **3.73** below 4.5. The 12 selectors the spec does measure all pass (section 4), and the gradient endpoints pass, so this is a selector-coverage/claim issue rather than a failure of the measured arithmetic.
- **Impact:** handoff section 3.1 says "code text" meets AA and the record section 1.5 says "CodeMirror text" is measured. Visible user code comments and several light-theme syntax classes do not. The G4 control also has these tokens, so this is inherited rather than introduced by P5-A, but P5-A is the accessibility pass and its test cannot detect the gap. The record's "tested subset" limitation is not specific enough to exclude code tokens.
- **Recommendation:** adjust the `[data-theme] .cm-comment` (and the light-theme number/def/property/string/attribute) tokens to >=4.5:1 and add representative `.cm-comment`/syntax-token selectors to S6-06; or explicitly narrow the claim to the container/base editor text and list the excluded token classes as a documented limitation. Do not claim code-text AA while these tokens remain below the threshold.

### QA-P5A-02 - Low - S6-07 omits the required close action and only infers toolbar wrapping/tab scrolling

- **Evidence:** the S6-07 action loop (lines 527-535) focuses only `.cell-run-btn` and `.cell-action-btn[data-action="copy"]`; there is no `.tab-close` focus, box or click assertion. `headerWrap` checks only `.app-header`, and tab scrolling is only the computed `overflow-x` of `.tabbar-container`. A temporary app copy with `.tab-close { display: none !important; }` passed S6-07 **2/2** on Chromium file:// and HTTP. A temporary `.app-header { min-width: 1400px }` copy failed at **1040 px** overflow, confirming the overflow check itself is not masked by `overflow: hidden`.
- **Impact:** a regression that removes or hides the tab close action at 360/768, or breaks actual toolbar wrapping/tab scrolling, would not be caught by the binding row, even though the handoff requires "run/close/copy actions remain clickable and focusable." The record section 1.5 honestly says "run/copy" rather than close, but the binding row is broader.
- **Recommendation:** add `.tab-close` focus, bounding-box and click/close assertions at both widths, plus a `.notebook-toolbar` wrap check and an actual tab scroll-width/scroll-position check.

### QA-P5A-03 - Low - S6-01's no-duplicate-name rule is only applied to toolbar buttons and cell actions

- **Evidence:** uniqueness is asserted for `.header-actions button` (line 187) and `.cell-action-btn` (line 219); tab names, export menu items and drawer close buttons are only asserted non-empty (lines 202, 227, 232). The app permits duplicate notebook names, so two tabs with the same name would both pass. The dynamically created error-log copy/dismiss buttons (app lines 1733-1747) are icon-only with `title` and emoji text and are outside the S6-01 selector set; `title` alone is not the accepted accessible-name contract. No duplicate/unnamed control was observed in the current fixture; this is a test-strength gap, not a current failure.
- **Impact:** the row's "no duplicate names on the same control set" assertion is narrower than its wording, and an unnamed/weakly named error-log row control is not covered (the latter may belong to the P5-D control inventory, but it should be explicitly deferred).
- **Recommendation:** assert uniqueness for the tab/menu/drawer sets where meaningful, and add row-action names (or explicitly defer them to S6-17) with `aria-label` plus row context.

### QA-P5A-04 - Low - The Phase 5 record leaves a required evidence item as `[DIFF CHECK PENDING]`

- **Evidence:** `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` line 104 says "Spec parse and scoped `git diff --check`: [DIFF CHECK PENDING]." The P5-A cycle log says "spec parse and scoped git diff --check clean." Independently, `node --check tests/phase5-a-accessibility.spec.js` is OK and `git diff --check` is clean.
- **Impact:** the record's evidence table is incomplete and inconsistent with the cycle log even though the underlying state is clean. An auditor should not have to infer the missing result, and the placeholder is not acceptable final evidence for the batch.
- **Recommendation:** replace the placeholder with the exact commands and results (`node --check ...`; `git diff --check`) and align the cycle-log wording.

### QA-P5A-05 - Informational - S6-03/S6-05 exercise less than their full row wording

- **Evidence:** S6-03 tests the button and F1 openers but not Ctrl+K (implemented at app 6212-6214); focus restore is checked only to `#btnCommandPalette`, and the F1 case opens after focus was already restored to that button, so an editor/other-control opener is not covered. S6-05 checks the role/`aria-live` attributes of save status and the Python banner but exercises only toast text and error-count updates; save-status and Python-banner text changes and their focus behavior are not exercised. S6-04 checks the inspector title contrast, not all drawer contents in both themes (S6-06 covers the error log rows).
- **Impact:** coverage gap, no current failure. The DOM contract is present; the dynamic announcement behavior for two of the four live regions is not demonstrated.
- **Recommendation:** add Ctrl+K and a non-button opener case; trigger a save-status/Python-banner update and assert text/focus; either broaden the drawer content contrast check or state the title-only scope.

### QA-P5A-06 - Informational - The S5-29 relocation is legitimate, but live identity is not pinned until P5-E

- **Evidence:** the Phase 4 guard now asserts the frozen G4 constants in the section 6.4 table; handoff Addendum A and Phase 5 record section 1.4 both record the relocation. `git diff a6f0d8a..HEAD` confirms the app changes are the P5-A accessibility work, and the full matrix plus the G4 negative control independently confirm behavior. No live-app identity comparison remains in S5-29.
- **Impact:** this is a correct phase-boundary relocation, not a relaxation of the historical pin. The only residual is that an accidental live-app identity change between P5-A and P5-E would not be caught by a committed static guard. P5-E must add the S6-21/S6-22 live identity pin.
- **Recommendation:** no change to S5-29; keep the P5-E live-app identity guard on the critical path for G5.

### QA-P5A-07 - Informational - Thin contrast margins on the dark primary/badge and gradient start

- **Evidence:** dark `#btnSaveNotebook` is **4.58:1** (G4 was 4.47), dark `.error-log-badge` is **4.62:1**, and the dark gradient start `#6264ef` is **4.577:1**. They pass, but by only about 0.08-0.12. The light error badge is 4.89 and the other measured selectors have more headroom.
- **Impact:** no current failure. A small future token change could silently drop one of these below AA; the current 4.58/4.62 values are not a comfortable margin.
- **Recommendation:** document the margin and consider a slightly darker dark-accent token, or pin the token values in a static guard so a future change is explicit.

---

## 8. Residual risks and limitations

- **Tested subset, not full WCAG.** The P5-A spec is DOM/Playwright based, with no axe and no real assistive-technology run. Screen-reader announcement quality, the accessibility tree, and every token/role are not proven. This is consistent with the handoff's stated subset, but the report does not claim full WCAG 2.2 conformance.
- **Code-token contrast is not in the fixed set.** See QA-P5A-01. The light theme has multiple visible syntax classes below 4.5 and the dark theme has at least the comment token below 4.5. The container-only selector gives a misleadingly high "code" result.
- **Nested role semantics are not verified in an accessibility tree.** `#statusErrorText` is a `role=status` nested inside `#statusErrorIndicator` `role=button`, and the tab close `<button>` is nested inside `role=tab`. ARIA "children presentational" behaviour can flatten descendants; the DOM attribute tests cannot detect an AT exposure issue. The handoff deliberately requires real close buttons, so this is a pattern to verify in P5-D/P5-E or with an AT, not a P5-A command failure.
- **S6-07 close/toolbar/tab-scroll coverage.** See QA-P5A-02. The overflow check itself is sound and not hidden by `overflow: hidden` (verified by the 1040 px mutant).
- **Record evidence placeholder.** See QA-P5A-04. The underlying parse/diff state is clean; only the record needs the final values.
- **Phase-boundary live identity.** S5-29 pins the historical G4 record; the live identity guard is promised to P5-E. Until then, S5-29 alone cannot detect live-app drift (QA-P5A-06).
- **Environment and matrix.** Chromium + Firefox on `file://` and loopback HTTP is the tested matrix. WebKit, real OS pickers, real Pyodide/matplotlib/sql.js and true CDN-denied operation remain outside P5-A. The app still loads CDN dependencies at boot; no offline-execution claim is made.
- **Layout trade-off.** The 600 px media query hides `.statusbar-right`, including `#statusPythonRuntime`; this is a deliberate narrow-layout choice, not a P5-A row failure, but it should be considered in the P5-D control/status inventory.
- **No application/test/record/plan/prior-report modification.** The only repository change from this review is this report.

---

## 9. Gate G5 status

**Gate G5: NOT DECLARED.** This report reviews only P5-A. The Phase 5 record and cycle log also leave G5 to the independent auditor. The P5-A matrix is green, but the findings above (especially the code-token contrast coverage and the S6-07 close-action gap) must be resolved or explicitly narrowed before the auditor can treat P5-A as closed. Only the independent auditor may declare Gate G5.

---

## 10. Verdict and attestation

**P5-A QA/QC verdict: PASS WITH FINDINGS.**

The P5-A submission is materially correct: it implements the intended names/roles, tab keyboard model, palette dialog/focus trap/restore, drawer semantics/focus, live-region attributes, measured AA token changes and narrow-layout rules; every submitted command reproduces green; the G4 control fails every row; and the full regression matrix, stability, rollback, list and inline checks are clean. The findings are coverage/evidence-honesty issues, not a false test pass or a broken control.

**Must fix or explicitly narrow before the auditor:** QA-P5A-01 (code-token contrast / code-text claim), QA-P5A-02 (S6-07 close/toolbar/tab-scroll coverage), QA-P5A-03 (S6-01 duplicate/name coverage), QA-P5A-04 (record `[DIFF CHECK PENDING]`). QA-P5A-05..07 are informational.

Attestation:

- App blob/SHA-256/bytes/CRLF/line identity and the G4 control identity as stated in section 1, verified before and after the runs.
- P5-A 28/28; G4 control 28/28 failed (assertion failures, no timeouts); full matrix 698/698; stability 140/140; rollback 2/2; `--list` 698 tests in 19 files; inline 206,633 chars; spec parse OK; `git diff --check` clean.
- No test was weakened, skipped, deleted or relaxed; no fixed sleep was used on the P5-A path; the only `setTimeout` in the spec file is the operational `test.setTimeout(120000)`.
- No prior QA/audit report, Phase 4 record, plan, rollback fixture or earlier-phase record was modified.
- The only repository change from this review is `docs/audit/Notebook_Studio_Phase5A_QAQC.md`.

---

## Addendum (2026-12-05): remediation verification on `6c51841`

Reviewed remediation HEAD **`6c5184105419676419e70a76f1c575e411067c1c`** ("P5-A QA remediation: syntax-token contrast, close-action and name coverage"), parent `0ad7d39` (this QA report), base batch `6695ea6`; branch `wp/phase1`, origin `07630d4`; working tree clean at the start and after every run. The commit touches four files: `scripts/notebook-studio.html`, `tests/phase5-a-accessibility.spec.js`, the Phase 5 implementation record and the cycle log. `tests/phase4-f-static-guards.spec.js` is unchanged by the remediation. The only repository change from this re-review is this addendum.

### A.1 Remediation identity

| Item | Value |
| --- | --- |
| Remediation HEAD | `6c5184105419676419e70a76f1c575e411067c1c` |
| App git blob | `d64e97f04e1fa28e49ad950cbb94ae6e88a7be8e` |
| App SHA-256 (CRLF working tree) | `DB5F8C666EE5DB1B22035CCCEEF6DA3FDF359665C501A4F5C519062B44786D46` |
| App bytes / CRLF / lines | **253,837 / 6,298 / 6,299** |
| Record §1.4 / §1.8 match | Yes - blob, SHA-256, bytes, CRLF and lines match the P5-A QA-remediation row |
| Plan git blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |

The app diff is limited to the syntax-token colours, the dark `--accent`/`--danger`/gradient start and the two error-row `aria-label`s. No storage key, `SCHEMA_VERSION`/`schemaVersion`, Studio Bus, output-persistence, dependency or single-file invariant changed.

### A.2 Independent command results

| Command | Result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK (206,769 chars)** |
| `npx playwright test tests/phase5-a-accessibility.spec.js --reporter=list` | **28/28 passed** (15.3 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (650 ms) |
| G4 control via `NB_APP_PATH` at SHA-256 `7733AD4A...`, 241,891 bytes | **28/28 failed**, every row/browser/origin; no timeout accepted as a pass |
| `npx playwright test --workers=3 --reporter=line` | **698/698 passed** (9.2 min), clean first pass, no CDN/CORS noise |
| Stability `--repeat-each=5 --workers=4` | **140/140 passed** (1.2 min) |
| `tests/phase1-rollback.spec.js` | **2/2 passed** (4.9 s) |
| `npx playwright test --list` | **698 tests in 19 files** |
| `node --check tests/phase5-a-accessibility.spec.js` | **OK** |
| `git diff --check` | **clean** |

The new spec still contains no `.skip(`, `.only(`, `test.fixme`, `waitForTimeout(` or fixed sleep; the only timeout is the operational `test.setTimeout(120000)`. The remediation diff adds assertions and does not remove or relax any prior assertion.

### A.3 Token-fix falsification and measured values

A temporary app copy was made outside the repository by changing only the dark `.cm-comment` token back from `#94a3b8` to `#64748b`; the repository was not modified. Running the new S6-06 through `NB_APP_PATH` produced **4/4 failures**, each at the token selector with:

```text
Error: dark token [data-cell-id="cThrow"] .cm-comment
Expected: >= 4.5
Received:    3.73
```

The temp copy was removed. This confirms the new token loop is non-vacuous and catches the exact regression the original review identified.

An independent Chromium probe on the candidate rendered the same seven `cm-*` classes in `[data-cell-id="cThrow"]` in both themes. All measured ratios pass:

| Token | Dark | Light |
| --- | ---: | ---: |
| `.cm-comment` | 6.92 | 5.54 |
| `.cm-def` | 8.28 | 5.93 |
| `.cm-keyword` | 6.70 | 5.38 |
| `.cm-number` | 8.26 | 5.02 |
| `.cm-operator` | 6.59 | 4.70 |
| `.cm-string` | 9.23 | 5.48 |
| `.cm-variable` | 16.96 | 17.85 |

The lowest rendered value is light `.cm-operator` at **4.70**; the dark minimum is **6.59**. Static token math over all 14 light and 14 dark `cm-*` classes now also shows every class >= 4.5. The dark `--accent` `#5f62ec` gives white text **4.725:1**, the dark gradient start is **4.725:1**, and dark `--danger` `#fca5a5` on the panel is **9.35:1**; the thin-margin finding is therefore addressed.

**Residual (non-blocking):** S6-06 enumerates the classes actually rendered in the fixture. It asserts `tokenSelectors.length > 0`, not the expected class set; a future renderer change that stops emitting a class would shrink the measured set rather than fail it. The fixture currently renders comment, def, keyword, number, operator, string and variable; several changed classes (`cm-property`, `cm-attribute`, `cm-atom`, `cm-variable-2`, `cm-string-2`, `cm-meta`, `cm-tag`) are not rendered and therefore not exercised by the loop, although their static token math passes. Adding an expected-class assertion would make the loop future-proof.

### A.4 S6-07 hidden-close mutant

A temporary app copy with `.tab-close { display: none !important; }` was run against the new S6-07 on Chromium. Both file:// and HTTP tests **failed 2/2** at `await expect(closeBtn).toBeFocused()` (received `inactive`), before the bounds/click assertions. The original S6-07 had passed the same hidden-close mutation in the first review; the new focus/bounds/activation assertions therefore pin the close action. The temp copy was removed.

### A.5 Finding status

| Finding | Status | Verification |
| --- | --- | --- |
| QA-P5A-01 (Medium) | **CLOSED** | New S6-06 token loop passes both themes; dark-comment revert fails 4/4 at 3.73; all rendered tokens >= 4.5; all 14 `cm-*` classes pass static token math. Residual expected-class-set observation above. |
| QA-P5A-02 (Low) | **CLOSED** | S6-07 now asserts `.notebook-toolbar` wrap, focuses/bounds-checks `.tab-close` at 360 and 768, and closes a tab at 768 with count decrease; hidden-close mutant fails 2/2. Residual: actual tab scrolling is still represented by computed `overflow-x`, not a scroll-position probe. |
| QA-P5A-03 (Low) | **CLOSED** | S6-01 now asserts unique tab, tab-close, export-menu and drawer-close names; error-row copy/dismiss buttons have `aria-label`s, with dynamic inventory explicitly deferred to S6-17. |
| QA-P5A-04 (Low) | **CLOSED** | Record placeholder replaced with the verified `node --check`/`git diff --check` clean result; independent commands agree. |
| QA-P5A-05 (Informational) | **CLOSED as scoped** | Ctrl+K is now exercised in S6-03; S6-05 remains intentionally a DOM/attribute check with announcement quality a documented non-claim. |
| QA-P5A-06 (Informational) | **CLOSED as scoped** | S5-29 relocation unchanged and still legitimate; live-app identity remains a P5-E obligation, not a P5-A defect. |
| QA-P5A-07 (Informational) | **CLOSED** | Dark accent/gradient start raised to 4.725; dark danger text raised to 9.35; the previous thin margins are widened. |

### A.6 Remediation verdict

**P5-A QA/QC remediation verdict: PASS.** QA-P5A-01..04 are closed on `6c51841`; the remaining observations are non-blocking residuals (expected token-class assertion and actual tab-scroll probing). P5-A 28/28, the G4 control 28/28 failed, the full matrix 698/698, stability 140/140, rollback 2/2, list 698/19, inline 206,769 and the parse/diff checks are independently reproduced.

**Gate G5 is NOT declared by this report.** The independent auditor still decides P5-A and Gate G5; P5-B..P5-E and the P5-E live identity guard remain outstanding.

Attestation:

- App identity as stated in A.1, verified against the record and the working tree.
- No test was weakened, skipped, deleted or relaxed; the remediation adds assertions and only fixes token colour/name metadata.
- Temporary mutations were made only in `%TEMP%` copies and removed; the repository app/tests/records/plan were not modified.
- The only repository change from this re-review is this addendum to the QA report.

---

## Addendum (2026-12-05): auditor-remediation verification on `4b75eb6`

Reviewed auditor-remediation HEAD **`4b75eb6be6e69da7aeb95f6b9df872e99e29f9fb`** ("P5-A auditor remediation: palette repeat-open, export-menu contract, record alignment"), parent `bed48e1` (independent Phase 5A auditor decision), on top of the prior QA closure `e5a5c2d`. Branch `wp/phase1`; origin `07630d4`; working tree clean at the start and after every run. The commit touches four files: `scripts/notebook-studio.html`, `tests/phase5-a-accessibility.spec.js`, the Phase 5 implementation record and the cycle log. No prior QA/audit report, plan, Phase 4 record/protocol, handoff or rollback fixture was modified. The only repository change from this re-review is this addendum.

### B.1 New identity and record agreement

| Item | Value |
| --- | --- |
| Remediation HEAD | `4b75eb6be6e69da7aeb95f6b9df872e99e29f9fb` |
| App git blob | `5ad13720832330c68b487f99c0192e77b4364bdf` |
| App SHA-256 (CRLF working tree) | `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` |
| App bytes / CRLF / lines | **254,087 / 6,304 / 6,305** |
| Record §1.4 / §1.9 match | Yes - blob, SHA-256, bytes, CRLF and lines match the P5-A auditor-remediation row |
| Plan git blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |

The app diff is limited to the repeated-open guard in `openCommandPalette()`; the test diff adds S6-01b and the repeated-open assertions. No storage/schema/Bus/output-persistence/dependency change was introduced.

### B.2 Independent command results

| Command | Result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK (207,019 chars)** |
| `npx playwright test tests/phase5-a-accessibility.spec.js --reporter=list` | **32/32 passed** (19.3 s): 8 tests x 2 origins x 2 browsers |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (593 ms) |
| G4 control via `NB_APP_PATH` at SHA-256 `7733AD4A...`, 241,891 bytes | **32/32 failed**, every test/browser/origin; no timeout accepted as a pass |
| `npx playwright test --workers=3 --reporter=line` | **702/702 passed** (9.2 min), clean first pass, no CDN/CORS noise |
| Stability `--repeat-each=5 --workers=4` | **160/160 passed** (1.4 min) |
| `tests/phase1-rollback.spec.js` | **2/2 passed** (4.8 s) |
| `npx playwright test --list` | **702 tests in 19 files** |
| `node --check tests/phase5-a-accessibility.spec.js` | **OK** |
| `git diff --check` | **clean** |

The spec still contains no `.skip(`, `.only(`, `test.fixme`, `waitForTimeout(` or fixed sleep; the only timeout is the operational `test.setTimeout(120000)`. The remediation diff only adds or strengthens assertions; no prior assertion was removed or relaxed.

### B.3 AUD-P5A-01 verification: repeated palette open

The app now early-returns from `openCommandPalette()` when `#commandPaletteModal` already has `show`, focuses the input and leaves `paletteOpener` untouched. S6-03 opens with F1, presses F1 again while the dialog is visible, then Esc and asserts focus returns to `#btnCommandPalette`. The full 32-test matrix passes.

A temporary app copy outside the repository removed only that early-return block. Running S6-03 through `NB_APP_PATH` produced **4/4 failures** at:

```text
Error: expect(locator).toBeFocused() failed
Locator: locator('#btnCommandPalette')
Expected: focused
Received: inactive
```

This reproduces the old BODY-focus edge and confirms the new assertion is non-vacuous. The temp copy was removed.

### B.4 AUD-P5A-02 verification: export-menu contract

S6-01b passes on all four matrix legs. It verifies the menu opens with the first item focused, ArrowDown/ArrowUp and Home/End move focus, Esc closes and restores `#btnExportMenu` with `aria-expanded=false`, and Tab closes the menu and continues focus to `#btnRunAll`. The record §1.2 export-menu row now says: "Esc closes and returns focus to the trigger; Tab closes and lets focus continue to the next control (native menu order)." That matches the shipped behavior and the test; the prior "focus return to the trigger" claim for Tab is gone.

### B.5 AUD-P5A-03 verification: record wording

Record §1.2 now states dark `--accent`/gradient start `#5f62ec` and white text **4.73:1**, matching the shipped token (independently computed 4.725). It also states that icon-only controls are explicitly labelled and that the SVG glyph inside a labelled control is `aria-hidden` where purely decorative, while acknowledging that some toolbar inline icons are not individually marked but no control lacks a name. The 32-test P5-A run verifies the control names; no remaining overstatement was found in §1.2.

### B.6 Finding status

| Finding | Status | Verification |
| --- | --- | --- |
| AUD-P5A-01 (Low) | **CLOSED** | Early-return guard present; S6-03 repeated-open path passes; removing the guard makes S6-03 fail 4/4 at `#btnCommandPalette` focus. |
| AUD-P5A-02 (Low) | **CLOSED** | Record corrected; S6-01b pins arrows/Home/End, Esc restore and Tab continuation to `#btnRunAll`; all 32 P5-A tests pass. |
| AUD-P5A-03 (Informational) | **CLOSED** | §1.2 states `#5f62ec` with accurate contrast and icon-labelling wording; no overstatement found. |
| AUD-P5A-04..07 (Informational) | **CLOSED as recorded** | The record §1.9 retains the P5-E live-identity obligation and the token-class/tab-scroll/AT/duplicate-name residuals; none is reopened as a P5-A blocker. P5-E must still implement S6-21/S6-22 and re-check AT/focus-outline scope before G5. |

The prior finding statuses from A.5 and the original section 7 are retained; this addendum only records the auditor-remediation closure.

### B.7 Final P5-A verdict

**P5-A QA/QC verdict: PASS.** AUD-P5A-01 and AUD-P5A-02 are closed on `4b75eb6`; AUD-P5A-03 is closed as documentation; AUD-P5A-04..07 remain documented informational residuals with the live-identity guard explicitly assigned to P5-E. The P5-A matrix is **32/32**, the G4 control is **32/32 failed**, the full matrix is **702/702**, stability is **160/160**, rollback is **2/2**, `--list` is **702 tests in 19 files**, inline is **207,019 chars**, and the parse/diff checks are clean. No test was weakened, skipped, deleted or relaxed.

**Gate G5 is NOT declared by this report.** P5-B..P5-E, the P5-E live-identity guard and the final G5 package remain outstanding; only the final independent audit may declare G5.
