# Notebook Studio — Phase 5 P5-A independent auditor decision

Auditor: independent (spawned reviewer; not the P5-A coder, the QA/QC reviewer, or any prior-phase
auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`e5a5c2d2aaa7c510b9bf9894d6a8da6dd3e668b0` ("QA: Phase 5A remediation closure") on top of `6c51841`
(P5-A QA remediation), `0ad7d39` (QA report), `6695ea6` (P5-A coder batch) and `a6f0d8a` (Phase 5
handoff). `origin/wp/phase1` is `07630d4`. The working tree was clean at the start and end of the
audit; the only repository change made by this review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §8 and Gate G5;
`docs/remediation/Notebook_Studio_Phase5_Handoff.md` §5, §10 and Addendum A;
`docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` §1 (including §1.8);
`docs/audit/Notebook_Studio_Phase5A_QAQC.md` (report and remediation-closure addendum);
`docs/security/Notebook_Studio_Trust_Model.md` as it stands; `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md`
§6 (frozen G4 identity); the Phase 4 static-guard spec; `scripts/notebook-studio.html`; and the P5-A
and Phase 4 specs.

**P5-A decision: APPROVE WITH FINDINGS.** The seven binding rows S6-01…S6-07 pass on both browsers
and both origins, the byte-exact G4 negative control fails 28/28, the full 698-test matrix and the
140-run stability matrix are green, and the application diff is confined to accessibility, focus,
theme-token and responsive CSS with no storage/schema/Bus/export-persistence/dependency change. The
findings are two Low-severity edge/claim defects and five informational guard-depth/documentation
notes; none invalidates a binding row. They must not be read as a pass on the untested scope in §11.

**Gate G5: NOT DECLARED.** This decision covers only batch P5-A. P5-B…P5-E, the P5-E live-identity
guard (S6-21/S6-22), the dependency/CI rows and the final frozen-candidate package are outstanding;
only the final P5-E independent audit may declare Gate G5. Nothing in this document is a G5
declaration.

---

## 1. Independent identity and package verification

| Item | Independently verified value |
| --- | --- |
| HEAD | `e5a5c2d2aaa7c510b9bf9894d6a8da6dd3e668b0` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `d64e97f04e1fa28e49ad950cbb94ae6e88a7be8e` |
| App SHA-256 (CRLF working tree) | `DB5F8C666EE5DB1B22035CCCEEF6DA3FDF359665C501A4F5C519062B44786D46` |
| Bytes / CRLF / lines | **253,837 / 6,298 / 6,299** |
| Record §1.4 / §1.8 identity agreement | Yes — blob, SHA-256, bytes, CRLF and lines all match |
| Pre-remediation P5-A candidate (6695ea6) | blob `01fc7ae4…`; SHA-256 `F26B38AF…`; 253,701 bytes / 6,296 CRLF / 6,297 lines (as recorded) |
| G4 negative-control file | SHA-256 `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145`; **241,891 bytes / 6,047 CRLF / 6,048 lines** |
| G4 control provenance | Its LF form is byte-identical to git blob `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` (235,844 LF bytes), verified by direct byte comparison |
| Plan | blob `9941b6ba12fc6423a3ec81a530c97ac72ac964fc`; `git diff b2883f5..HEAD -- notebook_studio_remediation_plan.md` is empty |
| Phase 4 record §6.4 | still carries blob `f14f598a…`, SHA `7733AD4A…`, 241,891 / 6,047 / 6,048; S5-29 pins exactly those constants |
| Commit file sets | `6695ea6` app + P5-A spec + Phase 4 guard + Phase 5 record/handoff/cycle log; `6c51841` app + P5-A spec + record + cycle log; `0ad7d39`/`e5a5c2d` QA docs only |

No prior QA/audit report, Phase 4 record/handoff/protocol, plan, rollback fixture or fixture file was
modified by the P5-A commits (`git diff --name-status a6f0d8a..HEAD` confirms). The P5-A candidate app
at `6695ea6` is blob `01fc7ae4…`; the shipped app is the remediated blob `d64e97f0…`.

---

## 2. Independent command evidence

All commands ran from the repository root on the working tree; no app, test, record or plan file was
modified by this review. Browser projects are the committed Chromium + Firefox matrix; origins are
`file://` and loopback HTTP.

| Check | Command | Independently observed result |
| --- | --- | --- |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK — inline script 1: 206,769 chars** |
| P5-A matrix | `npx playwright test tests/phase5-a-accessibility.spec.js --reporter=list` | **28/28 passed** (15.4 s) — 7 rows × 2 origins × 2 browsers |
| Phase 4 guards | `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (572 ms) |
| G4 negative control | `$env:NB_APP_PATH='<g4>'; npx playwright test tests/phase5-a-accessibility.spec.js --reporter=list` | **28/28 failed**, every row/browser/origin; representative assertion values: S6-06 dark `#btnSaveNotebook` **4.47**, S6-07 `.app-header` `flex-wrap` **nowrap**. No timeout was counted as a pass. |
| Full committed matrix | `npx playwright test --workers=3 --reporter=line` | **698/698 passed** (9.2 min), clean first pass; no Firefox CodeMirror boot timeout and no `fonts.gstatic.com` CORS console failure |
| Stability | `npx playwright test tests/phase5-a-accessibility.spec.js --repeat-each=5 --workers=4 --reporter=list` | **140/140 passed** (1.2 min) |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --reporter=line` | **2/2 passed** (5.2 s) |
| Test list | `npx playwright test --list` | **698 tests in 19 files** |
| Spec parse | `node --check tests/phase5-a-accessibility.spec.js` | **OK (exit 0)** |
| Whitespace | `git diff --check` | **clean (exit 0)** |
| Spec hygiene | scan of `tests/phase5-a-accessibility.spec.js` | no `.skip(`, `.only(`, `test.fixme`, `waitForTimeout(`; only `test.setTimeout(120000)` |

The full matrix is exactly the committed set: the 670 Phase 1–4 tests plus the 28 P5-A tests. The
pre-batch G4 control was hash-verified before the run. Unlike the record’s intermediate attempts, this
review saw no environment-only failure; the reported intermediate flake history is not being
overwritten by a clean run and was not counted as evidence here.

---

## 3. Independent falsification and probes

Temporary app copies were made under `%TEMP%\opencode`; the repository was not modified. The
repository app blob/SHA was re-verified after the probes.

| Probe | Observed | Conclusion |
| --- | --- | --- |
| Hidden tab close (`.tab-close { display:none !important }`) run through `NB_APP_PATH`, S6-07 Chromium | **2/2 failed** at `await expect(closeBtn).toBeFocused()` (`inactive`) | S6-07 genuinely pins the close action; the original QA-P5A-02 gap is closed |
| Oversized header (`.app-header { min-width:1400px }`) run through `NB_APP_PATH`, S6-07 Chromium | **2/2 failed** with page overflow **1040 px** at 360 px | The `overflow:hidden` page rule does not mask the overflow assertion |
| Dark comment token reverted to `#64748b`, S6-06 Chromium | **2/2 failed** at `dark token … .cm-comment`, **3.73** | The new syntax-token loop is non-vacuous and catches the original defect |
| Static token math over all 14 light + 14 dark `cm-*` classes | all **≥ 4.5:1**; minimum light `.cm-operator` **4.70**, dark minimum `.cm-operator` **6.59** | Token palette is AA for the full static class set, not only the rendered fixture |
| Key theme ratios | dark `--accent` white text **4.72**, light start **6.29**, both gradient ends **5.36**, dark `--danger-on` on `--danger` **9.35** | QA-P5A-07 thin-margin concern is addressed; the light operator (4.70) is the narrowest current margin |
| Export menu keyboard probe | open → first item focused; ArrowDown/Home/End move correctly; **Tab closes but focus lands on `#btnRunAll`**; Esc returns to `#btnExportMenu` | Up/down/Home/End/Esc are sound; see AUD-P5A-02 for the Tab/claim mismatch |
| Palette probe | normal button/F1 open focuses input; Esc restores `#btnCommandPalette`; **F1 pressed while already open, then Esc → focus on `BODY`** | Normal S6-03 paths are sound; repeated-open edge is AUD-P5A-01 |

---

## 4. Binding-row assessment (S6-01…S6-07)

The submitted spec was read line by line. It uses DOM/Playwright assertions, fresh contexts, synthetic
storage, `trackErrors`, no axe and no fixed sleeps on the P5-A path. The remediation diff only adds or
strengthens assertions; no prior assertion was deleted or relaxed.

| Row | Assessment |
| --- | --- |
| **S6-01** | Strong and non-vacuous. Asserts non-empty names for toolbar buttons, tabs, real `BUTTON` tab-closes, cell actions, language selects, all four export menu items, the status toggle, both drawer closes and the palette input; icon-only controls must carry `aria-label`; uniqueness is now asserted for toolbar, tabs, tab-closes, cell actions, export items and drawer closes; no positive `tabindex`. G4 fails on the first empty icon-only name. The dynamic error-row copy/dismiss controls are outside the row set and explicitly deferred to S6-17 (P5-D). Residual: the app permits duplicate user notebook names, so the fixture-based uniqueness could be defeated by two notebooks with the same name (AUD-P5A-07). |
| **S6-02** | Strong. Initial `aria-selected` and roving tabindex, exactly one `tabindex=0`, ArrowRight focus without activation, Enter activation and roving handover, ArrowLeft, Home/End focus, Space activation, and editor content survival across a switch. The post-activation focus expectation closes the recorded race without a sleep. 140/140 stability supports it. |
| **S6-03** | Strong on the required contract: labelled `role=dialog aria-modal=true`, input focused, Tab/Shift+Tab stay inside, ArrowDown updates `aria-activedescendant`/`aria-selected`, Esc and overlay click close, and focus returns to the opener; Ctrl+K is now exercised. The Tab trap is structurally trivial because the input is the only focusable control, and opener restore is exercised only to `#btnCommandPalette`. The repeated-open edge is AUD-P5A-01. |
| **S6-04** | Strong. Both drawers are labelled `region`s with `aria-hidden`/`inert` while closed, `aria-expanded` toggles, open/close/Esc/close-button paths, focus restore to the toggle, and a real JavaScript error populating the error log. Inspector title contrast is checked in both themes; S6-06 covers the error-log rows. |
| **S6-05** | Meaningful for the DOM contract: toast, save status, Python banner and runtime status carry `role=status aria-live=polite`; toast text updates without moving focus; a real error run updates the visible error count. Save-status and Python-banner text changes are attribute-checked only; announcement quality is a documented non-claim. Nested live-region exposure is AUD-P5A-06. |
| **S6-06** | Materially corrected. The fixed selector set passes both themes; the added loop measures every `cm-*` class actually rendered in the fixture cell and fails correctly on a reverted token. Gradient endpoint colours are checked (not every interpolated pixel). Residual: the loop asserts that at least one token class rendered, not an expected class set, so a renderer change that stops emitting a class would shrink coverage (AUD-P5A-05). |
| **S6-07** | Strengthened. At 360×640 and 768×1024 it asserts page overflow ≤ 1 px, header and toolbar wrapping, computed tab-bar horizontal scrolling, tab-close focus/bounds at both widths, actual tab close (count decrease) at 768, and run/copy focus/bounds. The hidden-close and wide-header mutants fail. Residual: actual tab scroll position is still inferred from computed `overflow-x`, and close activation is exercised at 768 only (AUD-P5A-05). |

All seven rows fail on the G4 control, so the P5-A tests are coupled to the new behavior rather than
to shared harness state.

---

## 5. Phase 4 S5-29 phase-boundary relocation

**Judgment: legitimate phase-boundary relocation, not an unjustified relaxation.**

- S5-29’s original subject is the Phase 4 final-package table. Once Phase 5 legitimately changes the
  shipped file, comparing §6.4 to the live app would make a correct historical record fail for the
  wrong reason. The guard still pins the exact G4 blob, SHA-256, bytes, CRLF pairs and lines *inside
  the §6.4 table*, so a corrupted or rewritten historical row is still caught. The relocation changed
  only the identity source: the plan pin, protocol pins, peer SHAs, G4 status logic, S5-row coverage
  and every behavioral assertion are untouched (`git diff a6f0d8a..HEAD -- tests/phase4-f-static-guards.spec.js`).
- The Phase 5 record §1.4 and handoff Addendum A both record the relocation and state that live-app
  identity moves to the P5-E guard (S6-21/S6-22). Addendum A was authored in the same batch, so it is
  the coder’s justification rather than independent evidence; the structural necessity above and the
  independently reproduced G4 control + 698-test matrix are what make it acceptable.
- Residual (AUD-P5A-04): until P5-E lands S6-21/S6-22 there is **no committed static guard on the live
  app identity**. A behavior-preserving app substitution between P5-A and P5-E would not be caught by
  S5-29. The guard also still defines an unused `appIdentity()` helper after the check was removed.
  S6-21/S6-22 are therefore on the critical path for G5; if P5-E does not implement them, G5 must not
  be declared.

This is a phase-transition trade-off, not a relaxation of the historical G4 pin.

---

## 6. Application diff review against G4

`git diff f14f598a… HEAD:scripts/notebook-studio.html` is **346 insertions / 95 deletions** and is
confined to accessibility markup, focus/ARIA logic, theme tokens and responsive CSS. Independently
verified invariants:

- **Storage/schema unchanged:** `STATE_KEY = 'np_notebook_state'`,
  `RECOVERY_KEY = 'np_notebook_state_recovery'`, `SCHEMA_VERSION = 1`, `MAX_SUPPORTED_SCHEMA_VERSION = 1`,
  persisted `schemaVersion: 1`, `np_theme`, `np_layout_width`, and the three documented
  `gemini_studio_*` keys (bus, v2 state, v1 queue) are present and unchanged. No new storage key is
  introduced elsewhere in the app diff.
- **Studio Bus unchanged:** one `new BroadcastChannel('gemini_studio_bus')`,
  `BUS_SCHEMA_VERSION = 2`, the v1 queue key and v2 state key, size/TTL/ack constants. S5-28 passes.
- **No output persistence:** `buildNotebookDocument` still maps through `toPersistedCell` and carries
  no output model; the Phase 2/4 persistence and export rows all pass in the full matrix.
- **Single file / no new dependency:** only inline CSS/markup/JS and one test file were added. The CDN
  list/versions are unchanged, no `<script src>`, `@import`, package or build step was added, and the
  inline script check passes at 206,769 chars.
- **Behavior review:** tabs keep `.tab-item`/`.tab-close` selectors (close is now a real button inside
  the tab); the export menu still opens/closes through the existing dropdown; palette selection,
  drawers, theme and width handlers keep their prior state semantics and now update ARIA state. The
  global Escape handler closes only open drawers and does not steal focus when they are already closed;
  `aria-expanded`/`aria-pressed`/theme label are synchronized. The full matrix exercises tab close,
  rename, export, palette, theme/width, drawers and cell actions with no regression. The one new
  behavior edge found is AUD-P5A-01; the export-menu Tab/claim mismatch is AUD-P5A-02.

The responsive rules (`max-width: 900px`/`600px`) wrap the header/toolbar/status regions, keep the tab
bar’s own horizontal scroll, wrap cell headers, and hide `.statusbar-right` at 600 px. Hiding the
Python runtime status at 600 px is a deliberate layout trade-off (already noted by QA) and is not a
P5-A row failure; it remains relevant to the P5-D inventory. The pre-existing `overflow:hidden` does
not mask the S6-07 overflow check (1040 px mutant fails).

---

## 7. QA closure verification

| QA finding | Status in this audit | Independent check |
| --- | --- | --- |
| QA-P5A-01 code-token contrast | **CLOSED** | Token loop passes; dark-comment revert fails 2/2 at 3.73; all 28 static `cm-*` classes ≥ 4.5 |
| QA-P5A-02 S6-07 close coverage | **CLOSED** | Hidden-close mutant fails 2/2 at focus; close is focused/bounds-checked at both widths and activated at 768 |
| QA-P5A-03 S6-01 name coverage | **CLOSED (with fixture-only residual)** | Unique tab/tab-close/export/drawer names asserted; error-row labels added and inventory deferred to S6-17 |
| QA-P5A-04 record placeholder | **CLOSED** | Placeholder gone; `node --check` and `git diff --check` independently clean |
| QA-P5A-05 partial row wording | **CLOSED as scoped** | Ctrl+K now exercised; S6-05 remains a DOM/attribute contract with announcement quality a documented non-claim |
| QA-P5A-06 relocation residual | **CLOSED as scoped** | Relocation judged legitimate; live identity remains a P5-E obligation (AUD-P5A-04) |
| QA-P5A-07 thin contrast margins | **CLOSED** | Dark accent 4.72, dark danger 9.35; only light operator at 4.70 is narrow now |

No remediation assertion weakened or deleted the original spec. The implementation record’s §1.8
accurately describes the four fixes; the evidence counts it states are independently reproduced on
the remediation blob.

---

## 8. Findings

### AUD-P5A-01 — Repeated palette open rebinds the focus-restore target; Esc leaves focus on `BODY` (Low; fix before G5)

- **Evidence:** `openCommandPalette()` always sets `paletteOpener = document.activeElement` when the
  active element is not `body`, including when the palette is already open. The document keydown
  handler calls `openCommandPalette()` for F1/Ctrl+Shift+P/Ctrl+K regardless of state. Probe on the
  shipped app: open via F1 (input focused), press F1 again, press Esc → `document.activeElement` is
  `BODY`. Normal open/close restores `#btnCommandPalette`.
- **Impact:** a keyboard user who re-triggers the palette (a plausible F1/Ctrl+K repeat while typing)
  loses focus on close. The required S6-03 paths (button, F1, Ctrl+K, overlay, Esc) pass; this is an
  uncovered edge, not a failure of the row matrix.
- **Action:** set the opener only when transitioning from closed (or ignore open requests while open),
  and add one regression assertion to S6-03. Non-blocking for P5-A, but do not carry into the G5
  package.

### AUD-P5A-02 — Record’s “Tab close returns focus to the trigger” is not what ships; export-menu keyboard is untested (Low; correct or fix before G5)

- **Evidence:** record §1.2 states the export menu supports “Esc/Tab close with focus return to the
  trigger”. In the shipped app the Tab branch closes the menu but does not focus the trigger; the
  probe observed focus land on `#btnRunAll` (the next toolbar control). Esc does return to
  `#btnExportMenu`, and `aria-expanded` becomes `false` on both. No P5-A row exercises the export-menu
  keyboard path; S6-01 only checks its names/roles.
- **Impact:** the implementation record overstates the behavior, and this keyboard path is not pinned
  by any committed P5-A test. The observed Tab behavior is not a keyboard trap (focus reaches a valid
  control), so this is not blocking.
- **Action:** either implement the claimed trigger restore (or explicitly document that Tab exits to
  the next control), and add the export-menu keyboard path to the P5-D S6-17 inventory. Correct the
  record in either case.

### AUD-P5A-03 — Record §1.2 carries two stale/overstated implementation statements (Informational; documentation)

- **Evidence:** §1.2 still says dark `--accent` is `#6264ef`; the shipped remediation value is
  `#5f62ec` (QA addendum A.3, cycle log and app all agree). §1.2 also says “decorative SVGs are
  `aria-hidden`”; seven toolbar SVGs (New, Open, Save, Export, Run All, Clear Outputs, Width) do not
  carry `aria-hidden`.
- **Impact:** documentation accuracy only. The seven SVGs sit inside buttons with visible text, so
  they do not change the accessible names; the accent value still passes AA (4.72). No behavior
  failure and no test failure.
- **Action:** align §1.2 with the shipped values/approach (or add the attribute), preferably in the
  next batch’s append-only record section.

### AUD-P5A-04 — S5-29 relocation is legitimate, but live identity is unpinned until P5-E (Informational; critical path)

- **Evidence:** §5 above; the Phase 4 guard still contains an unused `appIdentity()` after the live
  comparison was removed; S5-29 now verifies only the frozen §6.4 constants and the plan/protocol/G4
  status.
- **Impact:** no P5-A behavior defect. The only residual is that no committed static test pins the
  live app blob/SHA/bytes between P5-A and P5-E. The P5-E guard (S6-21/S6-22) is required to close
  this and is a precondition for G5.
- **Action:** implement S6-21/S6-22 in P5-E and remove or repurpose the dead helper then. No change to
  S5-29 is required for P5-A.

### AUD-P5A-05 — S6-06/S6-07 retain documented coverage residuals (Informational; guard depth)

- **Evidence:** S6-06 builds token selectors from the classes actually rendered and asserts only
  `tokenSelectors.length > 0`, not an expected class set; S6-07 infers tab scrolling from computed
  `overflow-x` and activates close only at 768 px. The hidden-close, wide-header and token-revert
  mutants all fail as intended.
- **Impact:** future render changes could silently shrink the token set, and a tab-scroll regression
  that keeps `overflow-x` unchanged could survive. Not current behavior defects; the static token
  math and full runtime rows cover today’s build.
- **Action:** consider an expected-class assertion and a real scroll-position probe in a later batch;
  no P5-A rework required.

### AUD-P5A-06 — Nested ARIA live/close controls are not verifiable from the DOM attributes (Informational; AT scope)

- **Evidence:** `#statusErrorText` (`role=status`, `aria-live`) is nested inside
  `#statusErrorIndicator` (`role=button`), and each close `<button>` is nested inside a `role=tab`.
  ARIA children-presentational behavior can flatten descendant roles in the accessibility tree. The
  P5-A tests assert attributes and focus behavior, not tree exposure; no real assistive technology was
  run (documented non-claim).
- **Impact:** announcement quality and AT exposure of the nested error count/close controls are not
  proven. This is consistent with the handoff’s DOM-based subset but should be explicitly re-checked
  or accepted as a limitation before G5.
- **Action:** verify with an AT/accessibility-tree probe in P5-D/P5-E, or restructure so the live text
  and close control are not descendants of a presentational-role parent.

### AUD-P5A-07 — Duplicate-name uniqueness is fixture-only; visible focus indicator is not pinned (Informational; test depth)

- **Evidence:** S6-01 asserts uniqueness within the seeded fixture, but the app legitimately allows two
  notebooks with the same name; such notebooks would produce duplicate tab names and “Close <name>”
  labels. The new `:focus-visible` outline rules are present in CSS but no committed P5-A assertion
  measures the outline; S6-01 only asserts tabindex/name.
- **Impact:** no current failure (fixture names are unique; the outlines are present). A regression
  that removes the visible focus indicator, or a real duplicate-name workspace, is outside the
  current pinned set.
- **Action:** decide whether duplicate notebook names are an accepted limitation (if so, record it),
  and pin the focus-visible outline in the P5-D/S6-21 static or computed-style checks.

No blocking finding was found. The seven binding rows, the control, the full matrix and the stability
run support acceptance of P5-A.

---

## 9. Carried limitations and non-claims

- **Tested accessibility subset, not WCAG 2.2 conformance.** Chromium + Firefox on `file://` and
  loopback HTTP, DOM/Playwright assertions, no axe and no real screen reader/assistive technology.
  Names, roles, attributes, focus behavior and measured contrast are what this batch verifies.
- **Contrast scope.** The fixed selector set, every syntax-token class rendered in the fixture cell,
  and gradient endpoint colours pass. Gradients are not sampled at every interpolated pixel; control
  text inside sandboxed user previews is out of scope. Light `.cm-operator` is the narrowest measured
  margin at 4.70.
- **Focus/ARIA scope.** Repeated palette open (AUD-P5A-01), export-menu Tab behavior/coverage
  (AUD-P5A-02), nested live/close roles (AUD-P5A-06), visible focus-outline pinning and duplicate-name
  workspaces (AUD-P5A-07) are not fully pinned. None is a binding-row failure.
- **Phase-boundary identity.** S5-29 pins the historical G4 identity; live-app identity remains a
  P5-E obligation (AUD-P5A-04). Until S6-21/S6-22 land, no committed static guard catches live-app
  drift.
- **Environment.** WebKit, real OS file pickers/permission UX, real Pyodide/matplotlib/sql.js,
  CDN-denied operation and cross-browser profiles remain outside this batch. The app still loads CDN
  dependencies at boot; no offline-execution claim is made. Rows S6-15/S6-16/S6-19 are P5-C.
- **Inherited scope.** Same-origin Studio Bus, no output persistence, Phase 4 format/failure contracts
  and the single-file/no-new-dependency rule are unchanged and remain covered by the Phase 1–4 rows.
- **Evidence history.** The record’s intermediate 694/698 and 690/698 attempts (Firefox CORS noise and
  CodeMirror boot timeouts, no assertion failures) are honestly reported and were not counted as
  passes. This review’s full matrix and stability runs were clean first passes; timeouts/CORS failures
  would not have been counted as passes.

---

## 10. Gate G5 status

**Gate G5: NOT DECLARED.** P5-A is one batch of five. P5-B (UI state/containment), P5-C (dependency
resilience/CI), P5-D (control/permission inventory, Mermaid decision) and P5-E (static guards, live
identity, final package) are outstanding, and the P5-E live-identity guard is a precondition. Only the
final P5-E independent audit may declare G5 on a frozen candidate. This document does not declare it,
does not pre-approve P5-B…P5-E, and does not convert the tested P5-A subset into a broader
accessibility, offline or cross-browser claim.

---

## 11. Decision and scope

**P5-A: APPROVE WITH FINDINGS.**

**Scope:** the shipped single-file app blob `d64e97f04e1fa28e49ad950cbb94ae6e88a7be8e` / SHA-256
`DB5F8C666EE5DB1B22035CCCEEF6DA3FDF359665C501A4F5C519062B44786D46` (253,837 bytes / 6,298 CRLF /
6,299 lines), the P5-A spec and rows S6-01…S6-07 on Chromium + Firefox over `file://` and loopback
HTTP, the byte-exact G4 control, the full 698-test matrix, the 140-run stability matrix, the rollback
row, the relocated Phase 4 S5-29 guard and the P5-A documentation claims reviewed above.

The acceptance is limited to that scope and carries the limitations in §9. AUD-P5A-01 and AUD-P5A-02
are Low-severity, non-blocking for the seven rows, and must be resolved or explicitly recorded before
the final G5 package. AUD-P5A-03…07 are informational.

---

## 12. Repository state and deliverable

- HEAD `e5a5c2d…`; app blob `d64e97f0…`; SHA-256 `DB5F8C66…`; 253,837 bytes / 6,298 CRLF / 6,299
  lines. G4 control SHA/bytes/CRLF/lines and LF-blob equality re-verified; plan unchanged; working
  tree clean before this report.
- No app, test, plan, record, handoff, QA report, protocol, cycle-log or fixture was modified by this
  review. Temporary mutants and probes were created only under `%TEMP%\opencode` and removed.
- The only repository change made by this review is this report, committed alone with the message
  `Audit (independent): Phase 5A decision`. Nothing was pushed, merged, reset, cleaned, stashed or
  switched.

**P5-A: APPROVE WITH FINDINGS. Gate G5: NOT DECLARED.**

---

## Amendment A (2026-12-05) — AUD-P5A-01…03 closure on `4b75eb6`

**Status: P5-A APPROVE / PASS (amended). AUD-P5A-01 and AUD-P5A-02 are CLOSED; AUD-P5A-03 is
CLOSED. AUD-P5A-04…07 remain informational. Gate G5 is still NOT DECLARED.** The original decision,
scope, findings and limitations remain in force except as amended here. Only the final P5-E audit may
declare Gate G5.

Reviewed commits: `4b75eb6be6e69da7aeb95f6b9df872e99e29f9fb` (“P5-A auditor remediation: palette
repeat-open, export-menu contract, record alignment”), parent `bed48e1` (the original decision), and
`6ec1fe0a32e3167bf1f07f22238182cdcf6a38fd` (QA closure addendum; QA-authored only). Repository
`C:\Git\notebook_studio`, branch `wp/phase1`, working tree clean at the start and end. The only
repository change made by this amendment review is this decision document.

### A1. Identity and change confinement

| Item | Independently verified value |
| --- | --- |
| Reviewed HEAD | `6ec1fe0a32e3167bf1f07f22238182cdcf6a38fd` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `5ad13720832330c68b487f99c0192e77b4364bdf` |
| App SHA-256 (CRLF working tree) | `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` |
| Bytes / CRLF / lines | **254,087 / 6,304 / 6,305** |
| Record §1.4 / §1.9 agreement | Yes — blob, SHA-256, bytes, CRLF and lines all match |
| Prior app (decision basis) | `d64e97f0…` / `DB5F8C66…` / 253,837 / 6,298 / 6,299 |
| App diff `bed48e1..4b75eb6` | **+6 lines**, only the repeated-open early return in `openCommandPalette()`; no storage key, `SCHEMA_VERSION`/`schemaVersion`, Studio Bus, export-persistence, dependency or single-file change |
| Test diff | +54 lines (S6-01b and the repeated-open S6-03 steps); no assertion removed or relaxed |
| Other files | record §1.2/§1.4/§1.6/§1.9 and cycle log updated; QA report changed only by the QA’s own `6ec1fe0` addendum; plan, Phase 4 record/protocol, handoff, fixtures and prior audits untouched |

The plan remains blob `9941b6ba…`. `git diff --check` is clean. The Phase 4 static guards (S5-28/29/30)
pass on the new app, including the unchanged frozen G4 identity and the plan pin.

### A2. Independent command evidence

| Check | Command | Independently observed result |
| --- | --- | --- |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK — 207,019 chars** |
| P5-A matrix | `npx playwright test tests/phase5-a-accessibility.spec.js --reporter=list` | **32/32 passed** (18.1 s) — 8 tests × 2 origins × 2 browsers, including S6-01b and the repeated-open S6-03 path |
| Phase 4 guards | `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (839 ms) |
| G4 control | `$env:NB_APP_PATH='<g4>'; npx playwright test tests/phase5-a-accessibility.spec.js --reporter=line` | **32/32 failed** (hash-verified G4 file, 241,891 bytes); all assertion failures, no timeout counted as a pass. S6-01b fails at 0 menuitems; the rest on the missing ARIA/focus/contrast/narrow behavior. |
| Stability | `npx playwright test tests/phase5-a-accessibility.spec.js --repeat-each=5 --workers=4 --reporter=line` | **160/160 passed** (1.4 min) |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --reporter=line` | **2/2 passed** (7.4 s) |
| Test list | `npx playwright test --list` | **702 tests in 19 files** |
| Spec parse / hygiene | `node --check` + scan | **OK**; no `.skip(`, `.only(`, `test.fixme`, `waitForTimeout(`; only `test.setTimeout(120000)` |
| Whitespace | `git diff --check` | **clean (exit 0)** |
| Full matrix, attempt 1 | `npx playwright test --workers=3 --reporter=line` | **690/702 passed, 12 failed** — all Firefox `fonts.gstatic.com` CORS console errors caught by `expectNone()` in unrelated Phase 3/4 rows (S4-27/28/29, S5-02/03a/03b/04/04c/05). No assertion failures; **all 32 P5-A tests passed**. Not counted as a pass. |
| Full matrix, attempt 2 | same command | **699/702 passed, 3 failed** — Firefox 60 s CodeMirror boot timeouts in `phase4-b-jupyter` S5-08 (`@http`) and S5-10 (`@file` and `@http`), no assertion executed; **all 32 P5-A tests passed**. Not counted as a pass. |
| Mutant (AUD-P5A-01) | temp app copy with the new early-return block removed; `-g S6-03 --project=chromium` | **2/2 failed** at `#btnCommandPalette` focus (`inactive`), reproducing the old `BODY`-focus edge |

**Evidence-honesty note.** The coder/QA reports claim a clean **702/702** full matrix at
`--workers=3`. I attempted it twice and did **not** reproduce a clean run: the first attempt lost 12
Firefox tests to Google-Fonts CORS noise and the second lost 3 Firefox tests to 60 s CodeMirror boot
timeouts. All failures are the documented environment flake class; none is an assertion failure, and
none occurred in the P5-A spec, which passed 32/32 inside both matrix runs. Timeouts/CORS failures are
not counted as passes. The P5-A scope is independently green; the clean full-matrix claim itself was
not independently reproduced on this host.

### A3. Finding closure

**AUD-P5A-01 (Low) — CLOSED.** `openCommandPalette()` now early-returns when
`#commandPaletteModal` already has `show`, refocuses the input and never rebinds `paletteOpener`
(app lines 6145-6150). S6-03 now opens with F1, presses F1 again while visible, then Esc and asserts
focus returns to `#btnCommandPalette`. The 32/32 matrix passes; removing only the new early return in a
temporary copy makes S6-03 fail 2/2 (Chromium, file + HTTP) at the trigger-focus assertion. The fix and
the regression assertion are both non-vacuous. Normal button/F1/Ctrl+K/Esc/overlay paths still pass.

**AUD-P5A-02 (Low) — CLOSED.** Record §1.2 now states: “Esc closes and returns focus to the trigger;
Tab closes and lets focus continue to the next control (native menu order).” New S6-01b passes on all
four legs and pins: 4 menuitems; first-item focus on open; ArrowDown/ArrowUp; Home/End; Esc closes,
clears `aria-expanded` and restores `#btnExportMenu`; Tab closes and continues focus to `#btnRunAll`.
The G4 control fails S6-01b at 0 menuitems, so the row is coupled to the new markup/behavior. The
earlier claim/test gap is closed.

**AUD-P5A-03 (Informational) — CLOSED.** Record §1.2 now names the shipped dark
`--accent`/gradient start `#5f62ec` (no stale `#6264ef` remains) and describes icon labelling
accurately (some toolbar inline glyphs are not individually `aria-hidden`, but every control has a
name). The stated “4.73:1” is the 3-decimal rounding of the true **4.7245:1** (4.72 at two decimals);
this 0.005-level difference is immaterial, still passes AA, and does not reopen the finding.

### A4. Remaining informational residuals (unchanged)

- **AUD-P5A-04:** live-app identity is still not pinned by a committed static guard until P5-E
  S6-21/S6-22; the Phase 4 guard still carries an unused `appIdentity()` helper. Record §1.9 records
  the P5-E obligation. Critical path for G5.
- **AUD-P5A-05:** S6-06 still enumerates only rendered token classes (no expected-class pin); S6-07
  still infers tab scrolling from computed `overflow-x` and activates close only at 768 px.
- **AUD-P5A-06:** accessibility-tree exposure of `role=status` inside `role=button` and the close
  button inside `role=tab` remains unverified by DOM tests; real-AT announcements are a documented
  non-claim.
- **AUD-P5A-07:** duplicate-name uniqueness remains fixture-based (the app allows duplicate notebook
  names), and the visible focus-indicator CSS is not pinned by a row. Record §1.9 records the
  duplicate-name residual; the focus-outline and close-at-768 details remain carried by this
  decision’s original §8/§9.

None of these is a P5-A blocking failure. The record now explicitly records the main residuals rather
than leaving them unstated.

### A5. Amended decision

**P5-A: APPROVE / PASS (amended).** AUD-P5A-01, AUD-P5A-02 and AUD-P5A-03 are closed on `4b75eb6`;
AUD-P5A-04…07 remain informational residuals. The amended scope is the app blob
`5ad13720832330c68b487f99c0192e77b4364bdf` / SHA-256
`AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` (254,087 bytes / 6,304 CRLF /
6,305 lines), the P5-A spec (32 tests, including S6-01b and the repeated-open case), the 32/32-failing
G4 control, the 160/160 stability run, the 6/6 static guards, rollback, list, inline, parse and diff
checks, and the documentation review above. The clean 702/702 full-matrix run is not independently
reproduced (see A2); the environment-only failures are not counted as passes and do not implicate the
P5-A rows. Restrictions and non-claims in the original §9 continue to apply.

**Gate G5: NOT DECLARED.** P5-B…P5-E, the P5-E live-identity guard, dependency/CI evidence and the
final frozen-candidate package remain outstanding; only the final P5-E independent audit may declare
G5.

### A6. Repository state and deliverable

- Reviewed HEAD `6ec1fe0…`; app blob `5ad1372…`; SHA-256 `AE964E5C…`; 254,087 bytes / 6,304 CRLF /
  6,305 lines, matching record §1.4/§1.9. Working tree clean before this amendment.
- Temporary mutant created only under `%TEMP%\opencode` and removed. No app, test, plan, record,
  handoff, QA report, protocol, cycle-log or fixture was modified by this review.
- This amendment is committed alone with the message
  `Audit (independent, amendment): Phase 5A findings closed`. Nothing was pushed, merged, reset,
  cleaned, stashed or switched.

**P5-A: APPROVE / PASS (amended; AUD-P5A-01…03 CLOSED; AUD-P5A-04…07 informational). Gate G5: NOT
DECLARED.**
