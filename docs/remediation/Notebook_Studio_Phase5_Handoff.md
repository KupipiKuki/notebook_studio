# Notebook Studio — Phase 5 handoff (UI polish, accessibility, dependency resilience)

Status: **binding specification for Phase 5 / Gate G5.** Written December 4, 2026 on `wp/phase1`
after Phase 4 closed and Gate G4 was declared by the independent auditor (`3527595`, amendment
`07630d4`). The Phase 4 final app is blob `f14f598a…` (241,891 bytes / 6,047 CRLF / 6,048 lines).

Governing plan: `notebook_studio_remediation_plan.md` §8 (Phase 5) and Gate G5, with findings
N13, N15, N16–N19. This handoff does not modify the plan, the rollback fixture, the Phase 4 record,
any QA/audit report, or any earlier phase record. Later batches append dated addenda; rows are never
renumbered.

## 1. Scope, non-negotiables and definitions

Phase 5 covers: a keyboard/screen-reader/contrast/narrow-layout accessibility pass; the UI state
matrix (theme, Markdown edit/collapse, inspector, package installer, preview sizing, long output,
large plots); CSS/HTML containment under those states; missing-CDN detection with graceful failure;
a dependency inventory/version/risk record and an integrity/CSP-versus-`file://` decision; CI that
runs the syntax check, the full browser suite and the Phase 5 accessibility/smoke checks; a complete
control inventory including denied permissions and fallbacks; and an explicit Mermaid/MathJax
decision that adds no rendering feature.

Non-negotiables (carried from Phases 1–4):

- One self-contained `scripts/notebook-studio.html`; **no new runtime dependency, CDN, framework or
  build step**. Test-only fixtures/helpers stay outside the shipped file.
- Accessibility checks are **DOM/Playwright assertions, not a new dependency** (no axe or other
  runtime/test package is added). The target is the app's own controls: accessible names, roles,
  keyboard operability, visible focus, dialog focus trap/restore, live status announcements, no
  keyboard traps, and WCAG 2.2 AA text contrast for the tested text; this is a tested subset, not a
  full conformance claim.
- Storage keys and `np_notebook_state.schemaVersion` stay as frozen; no output persistence; the
  Studio Bus contract is unchanged.
- Never weaken, delete, skip or relax a test; blocked is not passed; timeouts and environment noise
  are never counted as passes.
- The acceptance matrix remains Chromium + Firefox on `file://` and loopback HTTP; Chrome/Edge are
  supplementary only. WebKit, real OS pickers, real Pyodide/matplotlib/sql.js and true CDN-denied
  operation remain outside the matrix unless a row explicitly uses a labeled double.

Definitions:

- **Accessible name**: `aria-label`, `aria-labelledby`, associated `<label>`, or visible text.
- **Focus trap**: while the command palette is open, Tab/Shift+Tab cycle within it and cannot reach
  page controls behind it; Esc closes and focus returns to the opener.
- **Narrow viewport**: 360×640 (phone) and 768×1024 (tablet); the page must not scroll horizontally
  at either width and every toolbar/tab/cell action must remain reachable.
- **AA contrast**: computed foreground/background ratio ≥ 4.5:1 for normal text and ≥ 3:1 for large
  text, tested on a fixed set of selectors in both themes.

## 2. Source-confirmed current state (gap register)

| Finding | Current behavior (confirmed in the app) | Phase 5 target |
| --- | --- | --- |
| N13 | Marked + DOMPurify render Markdown; no Mermaid/MathJax lifecycle and no parity claim. | Test fences/task lists/images/sanitization/collapse; record that Mermaid/MathJax are **not** features and require separate approval. |
| N15 | Fonts, CodeMirror 5.65.16, js-yaml 4.1.0, marked 12.0.2, DOMPurify 3.5.1, Pyodide 0.25.1 and sql.js 1.10.3 load from CDNs; no integrity attributes; no boot check for a missing CodeMirror. | Exact inventory/versions/risks; a visible graceful-failure panel when CodeMirror is missing with storage untouched; optional deps stay fail-closed; document SRI/CSP vs `file://`; no false offline claim. |
| N16 | Playwright exists and the full 670-test suite is committed, but CI only runs three Phase 1 specs and not the syntax check/full matrix. | CI runs the inline-syntax check and the full suite on the Chromium + Firefox projects; workflow assertions in a static guard. |
| N17 | Clipboard/picker/download failure UX was completed in Phase 4. | Inventory denied/absent/cancel/fallback states; keep the Phase 4 contract. |
| N18 | `renderCells` rebuilds cell DOM; long output/large plot behavior is not tested; no media queries; toolbar/tabs can overflow at narrow widths. | UI-state tests, output scrolling, narrow-layout CSS and no horizontal overflow. |
| N19 | One app-wide sql.js DB; documented in Phase 3. | Re-assert scope/limits in the Phase 5 docs; no behavior change. |
| Accessibility | Only the sandbox iframe has `aria-hidden`/`tabIndex=-1`; no ARIA roles/labels/live regions anywhere else; tabs are `div`s with click handlers; the command palette focuses its input but has no focus trap/restore; drawers have no roles/`aria-expanded`; toast/status/banner are silent to assistive tech. | S6-01…S6-07 below. |
| Theme/viewport | `data-theme` dark/light with `np_theme`; no `@media` rules; contrast is not measured. | Theme persistence/editor colors/no content loss; AA contrast tokens; 360/768 layouts. |

## 3. Locked decisions

### 3.1 Accessibility contract

- Toolbar and dialog icon controls get an explicit accessible name; `title` alone is not the contract.
- Tabs use `role="tablist"`/`role="tab"`, `aria-selected`, roving `tabindex`, ArrowLeft/ArrowRight,
  Home/End, and Enter/Space; the close control is a real `<button class="tab-close" aria-label="Close
  notebook">` (existing click selectors keep working).
- The command palette is `role="dialog" aria-modal="true"` with a label; Tab is trapped, Esc closes,
  and focus returns to the control that opened it. Arrow navigation and Enter remain.
- The variable-inspector and error-log drawers are labelled regions with `aria-expanded` on their
  toggles, Esc close, and focus restore to the toggle; their close buttons are real buttons with names.
- Toast, save status, error count and the Python-loading banner are live regions
  (`role="status" aria-live="polite"`), so changes are announced without stealing focus.
- Every app control is keyboard operable with a visible focus indicator; no positive `tabindex`.
- Text contrast meets AA in both themes for body text, status text, buttons, code and error text.
  Tokens may be adjusted; no layout redesign.
- Narrow viewports 360 and 768 have no horizontal page scroll; the toolbar wraps, tabs scroll
  horizontally, and cell actions remain reachable.

### 3.2 Dependency resilience

- A boot guard checks `window.CodeMirror` before any notebook render. If it is missing, the app shows
  a visible dependency panel explaining that the editor requires a network-loaded dependency, does
  not initialize editors/import/export, and does not mutate storage; no uncaught error.
- `marked`, `DOMPurify` and `js-yaml` keep their Phase 2 fail-closed behavior; Pyodide/sql.js keep
  their explicit lazy-load errors. No new dependency is added.
- The exact CDN URLs/versions are recorded; pinned versions are not upgraded in this phase. SRI and a
  strict CSP are **evaluated and documented** against `file://` portability (SRI requires correct
  hashes and CORS; a CSP change is out of scope unless proven compatible), with no blanket upgrade.
- No offline-execution claim: the app may require network access on first load; the dependency panel
  states this.

### 3.3 UI/state behavior

- Theme switching persists `np_theme`, applies to the whole document, refreshes editor styling, and
  never loses content or focus.
- Markdown render/edit/collapse keeps the existing sanitizer fail-closed behavior; Mermaid/MathJax
  are not added. Code fences stay code.
- The inspector remains newest-wins and readable in both themes; the package installer surfaces
  empty/invalid/in-progress/failure states honestly (labelled micropip double in tests).
- HTML/CSS previews stay inside their sandboxed iframes and cannot affect host controls under theme
  or width changes; exports stay static and script-free.
- Long output and large plots scroll within the output region without breaking the page layout.

### 3.4 What does not change

Run generations/commit gate, the Pyodide queue, run-all, teardown, SQL scope/cap/timeouts, the Phase 4
document/Jupyter/Markdown/HTML formats and failure contract, the Studio Bus v2 contract, storage keys
and `schemaVersion`, and no output persistence.

## 4. Batch plan

| Batch | Plan §8 bullets | Scope | Rows | Gate evidence |
| --- | --- | --- | --- | --- |
| **P5-A** | 1 | Accessible names/roles, tabs, palette focus trap/restore, drawers, live regions, contrast, narrow layouts | S6-01…S6-07 | DOM/a11y assertions + 360/768 viewport probes |
| **P5-B** | 2, 3 | Theme, Markdown, inspector, installer, preview sizing, long output/plots, CSS/HTML containment | S6-08…S6-14 | state fixtures + containment/export probes |
| **P5-C** | 4, 5 | Missing-CDN graceful failure, dependency inventory/integrity decision, CI coverage | S6-15, S6-16, S6-19 | blocked-route boot fixture + workflow assertions |
| **P5-D** | 6, 7 | Control inventory, denied permissions/fallbacks, Mermaid/MathJax decision | S6-17, S6-18, S6-20 | inventory scan + docs decision |
| **P5-E** | all | static guards, trust/record/G5 map, final package | S6-21…S6-24 | guards + full matrix + controls |

Order is binding: A → B → C → D → E. C depends on A/B visual states; D is docs/inventory; E freezes.

## 5. Batch P5-A — accessibility and focus (S6-01…S6-07)

### 5.1 Rows (both browsers, `file://` + loopback HTTP, fresh contexts)

| Row | Scenario | Assertions |
| --- | --- | --- |
| S6-01 | Accessible names/roles | Every toolbar button, tab, tab-close, cell action, dropdown item, status toggle, drawer close and palette input has a non-empty accessible name; icon-only controls use `aria-label`; no duplicate names on the same control set. |
| S6-02 | Tab keyboard model | `role=tablist/tab`, `aria-selected` matches the active tab, roving `tabindex`; ArrowLeft/Right and Home/End move focus, Enter/Space activate, and switching tabs keeps the editor content. |
| S6-03 | Command palette focus | Open via the button and F1/Ctrl+K; `role=dialog`, `aria-modal`, label; Tab/Shift+Tab stay inside; Arrow/Enter select; Esc and overlay click close; focus returns to the opener; no page control behind receives focus. |
| S6-04 | Drawers | Inspector and error-log toggles expose `aria-expanded`; panels have a role/label; Esc/close hides and restores focus; contents remain readable in both themes. |
| S6-05 | Live regions | Toast, save status, error count and Python banner are `role=status`/live and update text without moving focus; error count changes are announced. |
| S6-06 | Contrast | Computed ratios for body, status, buttons, code and error text ≥ 4.5:1 (large ≥ 3:1) in dark and light themes. |
| S6-07 | Narrow viewports | At 360×640 and 768×1024, no horizontal page overflow; toolbar wraps; tabs scroll; run/close/copy actions remain clickable and focusable. |

### 5.2 Evidence and DoD

Static syntax + the P5-A spec on both browsers/origins; the full suite; a byte-exact pre-P5-A control
(app blob `f14f598a…`) classified per row; full matrix; stability; rollback; list; inline; identity.
Expected control failures: S6-01…S6-05 fail (no ARIA/focus contract); S6-06/S6-07 may fail on contrast
or overflow; document exactly.

## 6. Batch P5-B — UI state matrix and containment (S6-08…S6-14)

| Row | Scenario | Assertions |
| --- | --- | --- |
| S6-08 | Theme switching | Toggle both directions; `data-theme` and `np_theme` change; editor/status/output colors update; content, focus and scroll position survive; reload keeps the choice. |
| S6-09 | Markdown states | Render, edit, collapse and rerender a Markdown cell; sanitized output stays fail-closed; raw HTML/script never runs; code fences stay code; Mermaid/MathJax are not claimed. |
| S6-10 | Inspector | Open/refresh/close with an empty and a populated state (labelled doubles); newest-wins; readable both themes; close restores focus. |
| S6-11 | Package installer | Empty input, invalid package, in-progress and failure states via a labelled micropip double; no false success; input remains keyboard reachable. |
| S6-12 | Preview sizing | HTML/CSS preview iframe resizes with long content and a large plot; the height is clamped; no host scroll break; resize messages from a wrong source/shape are ignored. |
| S6-13 | Containment | Hostile CSS/HTML cannot change host controls or leak outside its sandboxed iframe under both themes and 360/768 widths; export stays script-free. |
| S6-14 | Long output/plot | Long stdout and a large plot scroll inside the output region; page layout and toolbar stay usable; export notes remain honest. |

## 7. Batch P5-C — dependency resilience and CI (S6-15, S6-16, S6-19)

| Row | Scenario | Assertions |
| --- | --- | --- |
| S6-15 | Missing essential CDN | With the CodeMirror URL aborted, boot shows the dependency panel, initializes no editor, does not throw a page error, and leaves storage untouched; a reload with the CDN restored boots normally. Optional dependencies keep their fail-closed/lazy errors. |
| S6-16 | Dependency inventory/integrity | The record/trust model lists every CDN URL and pinned version; the app contains no unpinned upgrade; the SRI/CSP-vs-`file://` decision is documented; the UI makes no offline-execution claim. |
| S6-19 | CI coverage | The workflow runs the inline-syntax check and the full Playwright suite on Chromium + Firefox, uploads the report, and is asserted by a static guard. (Live GitHub Actions execution is environment-blocked and reported as such.) |

## 8. Batch P5-D — control inventory, permissions, Mermaid decision (S6-17, S6-18, S6-20)

| Row | Scenario | Assertions |
| --- | --- | --- |
| S6-17 | Control inventory | An automated scan covers every toolbar button, dropdown item, tab/close, cell action, status toggle and dialog/drawer control: each has a name/role and is keyboard reachable; a documented inventory table matches the source. |
| S6-18 | Denied permissions/fallbacks | Clipboard/picker/storage/network denial states are inventoried and behave per the Phase 4 contract (no false success; explicit fallback); no new permission is requested. |
| S6-20 | Mermaid/MathJax decision | The decision is documented as **not implemented / separate approval**; a Mermaid-looking fence renders as code, and no missing-Mermaid/MathJax console error is introduced. |

## 9. Batch P5-E — static guards, docs, final package (S6-21…S6-24)

| Row | Assertion |
| --- | --- |
| S6-21 | Source guards: ARIA roles/labels/live regions, tab model, palette focus trap/restore, drawer semantics, media queries, dependency boot guard and CI workflow markers; storage keys/schema and the Phase 1–4 invariants unchanged. |
| S6-22 | Docs: record identity (live app blob/SHA/bytes/CRLF/lines), Phase 5 section and Gate G5 map, dependency inventory, accessibility/integrity limits, plan unchanged, G5 pending until the auditor. |
| S6-23 | Every `tests/phase5-*.spec.js` is free of `.skip`/`.only`/`fixme`/fixed sleeps; all S6 rows are exercised. |
| S6-24 | Final package: full matrix, stability, rollback, `--list`, inline syntax, diff check, byte-exact controls, identity. |

## 10. Evidence commands, controls and fixtures

Per batch: the P5 spec matrix (both browsers/origins), a byte-exact prior-batch control via
`NB_APP_PATH`, the P1–P4 regressions (or the full matrix), stability `--repeat-each=5`, rollback,
`--list`, inline syntax, spec parse, `git diff --check`, and the identity table.

- P5-A control: app blob `f14f598a…` (Phase 4 final / G4). Later controls are the prior batch's final
  blob recorded in the Phase 5 record.
- Viewports: 360×640 and 768×1024, plus the default.
- CDN-denied fixture: `page.route` aborts the CodeMirror URL (labeled API-boundary double); restore
  and reload.
- A11y assertions are DOM-based; no axe dependency.
- CI execution on GitHub is blocked in this environment; the workflow file and the local commands are
  verified, and the limitation is recorded.

## 11. Stop conditions

Stop and report (do not weaken or skip) if:

- a requirement needs a runtime dependency, a new CDN, a worker, a build step, or a second HTML file;
- a full WCAG conformance claim would be needed rather than the tested subset;
- a contrast fix requires a visual redesign rather than token adjustments;
- the missing-CDN failure cannot be made non-destructive without a runtime dependency;
- a row can only pass by relaxing an assertion, adding a fixed test sleep, or skipping;
- CI cannot be verified beyond the workflow file and must be marked blocked;
- the 120 s per-test budget is exceeded (report; local `test.setTimeout` only).

## 12. Documentation deliverables

- `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` (append-only per batch).
- `docs/security/Notebook_Studio_Trust_Model.md`: Phase 5 section (accessibility subset, dependency
  inventory/limits, no offline claim, containment).
- `docs/remediation/Notebook_Studio_Cycle_Log.md`: one section per batch.
- Independent `docs/audit/Notebook_Studio_Phase5*_QAQC.md` and
  `..._Auditor_Decision.md` authored only by QA/auditor.
- Addenda to this file only (dated); never rewrite earlier sections or renumber rows.

## 13. Row index

| Row | Batch | Subject |
| --- | --- | --- |
| S6-01 | P5-A | Accessible names and roles |
| S6-02 | P5-A | Tab keyboard model |
| S6-03 | P5-A | Command-palette focus trap/restore |
| S6-04 | P5-A | Drawer semantics and focus |
| S6-05 | P5-A | Live status regions |
| S6-06 | P5-A | AA contrast |
| S6-07 | P5-A | Narrow viewports |
| S6-08 | P5-B | Theme switching |
| S6-09 | P5-B | Markdown states |
| S6-10 | P5-B | Inspector |
| S6-11 | P5-B | Package installer |
| S6-12 | P5-B | Preview sizing |
| S6-13 | P5-B | CSS/HTML containment |
| S6-14 | P5-B | Long output and plots |
| S6-15 | P5-C | Missing-CDN graceful failure |
| S6-16 | P5-C | Dependency inventory/integrity |
| S6-17 | P5-D | Control inventory |
| S6-18 | P5-D | Denied permissions/fallbacks |
| S6-19 | P5-C | CI coverage |
| S6-20 | P5-D | Mermaid/MathJax decision |
| S6-21 | P5-E | Static guards |
| S6-22 | P5-E | Docs/identity/G5 map |
| S6-23 | P5-E | Spec hygiene |
| S6-24 | P5-E | Final G5 package |

## Addendum A — P5-A implementation notes (2026-12-04)

- **Control identity.** The P5-A negative control was extracted from committed blob `f14f598a…`
  (Phase 4 final / G4) into `%TEMP%\opencode\notebook-studio-g4.html`; the CRLF form is 241,891 bytes,
  SHA-256 `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145`, 6,047 CRLF pairs and
  6,048 lines, matching the Phase 4 record. A different `pre-p4e` temp file present in the environment
  is **not** the G4 build and was not used as the control.
- **Phase 4 guard boundary.** Because Phase 5 legitimately changes the shipped file,
  `tests/phase4-f-static-guards.spec.js` S5-29 now pins the historical G4 identity inside the Phase 4
  §6.4 table instead of comparing it to the live app. Live-app identity is pinned by the Phase 5
  static guard added in P5-E (S6-21/S6-22). The relocation is recorded in the Phase 5 implementation
  record §1.4; it is not a relaxation of the historical pin.
- **Contrast measurement.** The P5-A spec freezes CSS transitions only while the probe reads computed
  styles, so a theme change is measured at final token values in both browsers. This is test-only and
  does not change the shipped app.
- **Scope reminder.** P5-A verifies the tested subset (names/roles, keyboard model, focus trap and
  restore, live regions, AA contrast for a fixed selector set, 360/768 layouts). It does not claim
  full WCAG 2.2 conformance and does not add axe or any other dependency.
