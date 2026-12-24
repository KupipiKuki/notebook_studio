# Notebook Studio — Phase 5 implementation record

Status: **Phase 5 implemented through P5-E; independent QA/QC and the final auditor have approved the
package, and Gate G5 is DECLARED** for the tested scope (`docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md`,
commit `8666807`). This record is append-only per batch. The binding specification is
`docs/remediation/Notebook_Studio_Phase5_Handoff.md` (committed as `a6f0d8a` on `wp/phase1`).
Governing plan: `notebook_studio_remediation_plan.md` §8 and Gate G5.

Baseline for P5-A: `a6f0d8a` (Phase 5 handoff; Phase 4 final app is the G4 build). This record does
not modify the plan, the rollback fixture, the Phase 4 record, earlier-phase records, or any QA/audit
report.

## 1. Batch P5-A — accessibility and focus (S6-01…S6-07)

### 1.1 Scope

Handoff §5 rows S6-01…S6-07: explicit accessible names and roles; the tablist keyboard model; command
palette dialog/focus trap/restore; drawer semantics and focus restore; live regions; AA contrast for
the tested text set; 360 and 768 narrow layouts. No P5-B…P5-E behavior is claimed here.

### 1.2 Change register (`scripts/notebook-studio.html`)

| Area | Change |
| --- | --- |
| CSS utilities and focus | Added `.sr-only`; global `:focus-visible` outline (3px accent, 2px offset) with explicit rules for tabs, cell actions, dropdown items, palette options and install buttons; `.tab-close` is now a button reset with a visible focus outline. |
| Responsive CSS | Added `@media (max-width: 900px)` and `(max-width: 600px)`: header/actions/toolbar/status wrap, tab bar keeps its own horizontal scroll, container padding shrinks, cell header and package input wrap, `statusbar-right` is hidden at 600px. No page-level horizontal scrolling is introduced. |
| Toolbar/markup names | Export trigger exposes `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`; export items are `role="menuitem" tabindex="0"`. Width toggle exposes `aria-pressed`; inspector toggle exposes `aria-controls`/`aria-expanded`; palette trigger exposes `aria-haspopup="dialog"`/`aria-expanded`; theme toggle label changes with the current theme (`Switch to light theme` / `Switch to dark theme`) instead of `aria-pressed`; file and package inputs are labelled; icon-only controls are explicitly labelled and the SVG glyph inside a labelled control is `aria-hidden` where it is purely decorative (some toolbar inline icons are not individually marked, but no control lacks a name). |
| Tabs | `#tabsList` is `role="tablist"`; each tab is `role="tab"` with an explicit name, `aria-selected`, a stable id and roving `tabindex`; ArrowLeft/ArrowRight/Home/End move focus; Enter/Space activates; the close control is a real `<button class="tab-close">` with a per-notebook name; focus returns to the active tab after keyboard activation. Existing `.tab-item`/`.tab-close` click selectors are unchanged. |
| Command palette | Overlay is presentation; the panel is `role="dialog" aria-modal="true"` labelled by a visually hidden title; the input is a labelled `combobox` with `aria-controls`, `aria-expanded` and `aria-activedescendant`; options carry ids, `role="option"` and `aria-selected`; Tab/Shift+Tab stay in the dialog; Esc and overlay click close; the opener is captured and focus is restored. Opening/focusing uses `requestAnimationFrame` instead of a fixed sleep. |
| Drawers | Variable inspector and error log are labelled `region`s with `aria-hidden` and `inert` while closed. Their toggles expose `aria-expanded`; close controls are real named buttons; Esc and close hide the drawer and restore focus to the toggle. Error rows continue to use data-only delegated handlers. |
| Live regions | Toast (`role=status`, `aria-live=polite`, `aria-atomic`), save status, error count text, Python runtime status and the Python loading banner are live regions. Error-count changes still update the same visible text. |
| Export menu keyboard | Arrow/Home/End navigation and Enter/Space activation; Esc closes and returns focus to the trigger; Tab closes and lets focus continue to the next control (native menu order). `aria-expanded` stays in sync with the menu state. |
| Theme/width state | Theme switching updates the toggle's accessible label; width switching keeps `aria-pressed` in sync with the current mode. |
| Contrast tokens | Light theme: `--danger` `#b91c1c`, `--success` `#047857`, `--warning` `#b45309`, `--text-muted` `#5a6a7d`, tag colours `#1d4ed8`/`#92400e`/`#0369a1`/`#b91c1c`, `--danger-on` white. Dark theme: `--accent`/gradient start `#5f62ec` (white text 4.73:1), `--accent-ink` `#a5b4fc` for accent-coloured text, `--danger` `#fca5a5` with `--danger-on` dark, token colours as in §1.8. Both gradients end at `#0e7490` so white text on the gradient endpoints is ≥4.5:1. No layout redesign. |

No change to storage keys, `SCHEMA_VERSION`/`schemaVersion`, output persistence, the Studio Bus
contract, the run generation guard, the Pyodide queue, run-all, teardown, SQL scope, or the Phase 4
document/export formats.

### 1.3 Behavior notes

- The tab focus model follows the WAI-ARIA tabs pattern (roving tabindex; activation on Enter/Space).
  Mouse clicks, double-click rename, and existing tab-close selectors keep their behavior.
- The palette remains a combobox/listbox: DOM focus stays in the input while
  `aria-activedescendant` tracks the active option. Tab is trapped because the input is the only
  focusable control in the modal.
- Drawer focus is restored only when a drawer actually closes, so a global Esc with drawers already
  closed never steals focus from the editor.
- S6-02 waits for the active tab to receive focus after Enter/Space activation (focus is applied in a
  `requestAnimationFrame`) before sending the next key. The first stability attempt exposed this test
  race; the fix removes it without a fixed sleep.
- Contrast is measured from computed styles on a fixed selector set in both themes. Theme-change
  transitions are settled by a measurement-only style override in the test, so the probe reads final
  token values rather than interpolated colours.

### 1.4 Application identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P5-A (Phase 4 final, Gate G4) | `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` | `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` | 241,891 | 6,047 | 6,048 |
| P5-A candidate | `01fc7ae477dfa5fc2736f198515f94693ac6791f` | `F26B38AF53AC238A45EC71F78D7A7B095645A9923DD88F200EC41F1A9B68AFDE` | 253,701 | 6,296 | 6,297 |
| P5-A QA-remediation candidate | `d64e97f04e1fa28e49ad950cbb94ae6e88a7be8e` | `DB5F8C666EE5DB1B22035CCCEEF6DA3FDF359665C501A4F5C519062B44786D46` | 253,837 | 6,298 | 6,299 |
| P5-A auditor-remediation candidate | `5ad13720832330c68b487f99c0192e77b4364bdf` | `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` | 254,087 | 6,304 | 6,305 |
| P5-C candidate (P5-B final + boot guard) | `d8e470fc4bd991e7580ad548064453dd07afc0ba` | `4EAD4CFBFD7CD81CF9C201A67B06AF7778EE74DC764A91C117CC2A16ED61AF47` | 255,907 | 6,355 | 6,356 |
| P5-C QA-remediation candidate (focus/inert panel) | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` | 256,613 | 6,373 | 6,374 |

Negative-control app: the byte-exact G4 file extracted from git blob `f14f598a…` to
`%TEMP%\opencode\notebook-studio-g4.html` (SHA-256 and 241,891 bytes verified above;
`git hash-object --no-filters` of the LF extraction equals the blob).

Phase-transition test contract: `tests/phase4-f-static-guards.spec.js` S5-29 previously compared the
**live** app identity to the Phase 4 §6.4 table. Phase 5 legitimately changes the live app, so S5-29
now pins the Phase 4 table to the frozen G4 constants, while live-app identity is pinned by the Phase
5 static guard added in P5-E (S6-21/S6-22). This is a phase-boundary relocation of the assertion, not
a relaxation: the historical G4 identity remains exact, and every Phase 5 batch identity is recorded
here.

### 1.5 Tests added (`tests/phase5-a-accessibility.spec.js`)

Both browsers, `file://` + loopback HTTP, fresh contexts, synthetic storage, `trackErrors(...)`, no
`.skip`/`.only`, no fixed sleeps. Contrast is DOM-computed; no axe or new dependency.

| Row | Assertion |
| --- | --- |
| S6-01 | Every toolbar button, tab, tab close, cell action, language select, dropdown item, status toggle, drawer close and the palette input has a non-empty accessible name; icon-only toolbar controls use `aria-label`; tab closes are `BUTTON`s; cell-action names are unique; no positive `tabindex`. |
| S6-02 | `role=tablist/tab`, exact `aria-selected`, one roving `tabindex=0`; ArrowLeft/Right and Home/End move focus without activating; Enter and Space activate; editor content survives a switch away and back. |
| S6-03 | Palette is a labelled `role=dialog aria-modal=true`; input is focused; Tab/Shift+Tab stay inside; ArrowDown updates `aria-activedescendant`/`aria-selected`; Esc and overlay click close and restore focus to the opener. |
| S6-04 | Inspector/error-log are labelled regions with `aria-expanded` toggles; open/close state, Esc and close-button paths hide the drawer and restore focus; inspector title meets contrast in both themes. |
| S6-05 | Toast, save status, Python banner and runtime status are `role=status`/`aria-live=polite`; error text is live; a programmatic toast does not move focus; a real JavaScript error updates the visible error count. |
| S6-06 | Computed contrast ≥4.5:1 in dark and light for body, save status, a normal and primary button, cell prompt, run button, CodeMirror text, output error, error-log message/time/tag/badge; white text on both gradient endpoints also ≥4.5:1. |
| S6-07 | At 360×640 and 768×1024: no horizontal page overflow, header wraps, tab bar scrolls, run/copy actions stay focusable and inside the viewport. |

S6-01b (split from S6-01) pins the export-menu keyboard contract (arrows/Home/End, Esc restore,
Tab continuation). S6-03 also covers a repeated open while the palette is already visible.

### 1.6 Evidence

- P5-A matrix: **28/28 passed** (7 rows × 2 origins × 2 browsers); the final app build.
- Negative control on the byte-exact G4 app: **28/28 failed** — every row on every
  browser/origin combination (S6-01…S6-07).
- Full regression matrix: **698/698 passed** at `--workers=4` on the clean rerun after the S6-02
  focus-wait change, including every Phase 1–4 row, the relocated Phase 4 identity guard and the new
  P5-A rows. An intermediate final-bytes attempt was 694/698 with four Firefox `fonts.gstatic.com`
  CORS console errors only (Phase 4 Jupyter rows, no assertion executed); it was not counted as a
  pass.
- Stability (`--repeat-each=5`, P5-A spec): **140/140 passed** at `--workers=4` on the clean rerun.
  The first attempt was 135/140: one S6-02 focus race (fixed by waiting for the post-activation
  `requestAnimationFrame` focus before sending the next key) and four Firefox 60 s CodeMirror boot
  timeouts with no assertion executed. Timeouts were not counted as passes.
- Rollback: **2/2 passed**; `--list`: **698 tests in 19 files**; inline syntax: **OK (206,633
  chars)**.
- Spec parse (`node --check` on the spec) and scoped `git diff --check`: **clean** (exit 0).

### 1.7 Limitations and non-claims

- This is the tested accessibility subset from the handoff, not a full WCAG 2.2 conformance claim.
  Screen-reader announcement quality was not tested with a real assistive technology; DOM semantics,
  names, focus behavior and measured contrast are what is verified.
- Contrast is measured for the fixed selector set, every syntax-token class rendered in the test code
  cell, and the gradient endpoint colours; gradients are not sampled at every interpolated pixel.
  Control text inside sandboxed user previews is out of scope (opaque origin, user content).
- The verification matrix remains Chromium + Firefox on `file://` and loopback HTTP. WebKit is not
  part of the matrix. Native OS pickers, real Pyodide/matplotlib/sql.js and true CDN-denied operation
  remain outside this batch's evidence.
- Transition-freezing for measurement is test-only and does not change the shipped app.

### 1.8 P5-A QA remediation (QA-P5A-01…04)

Independent QA report `docs/audit/Notebook_Studio_Phase5A_QAQC.md` (commit `0ad7d39`) returned
**PASS WITH FINDINGS**. The coder remediated all four actionable findings; no assertion was weakened,
skipped or deleted.

| Finding | Resolution |
| --- | --- |
| QA-P5A-01 (Medium): S6-06 measured the CodeMirror container, not syntax-token text; comments and several light-mode tokens failed AA. | Token colours corrected (dark comment `#94a3b8`, dark operator `#fb7185`; light comment `#5a6a7d`, number `#b45309`, def/attribute `#0369a1`, property `#0e7490`, string `#047857`). S6-06 now enumerates every `cm-*` class rendered in the test code cell and requires ≥4.5:1 for each in both themes; the fixture includes a comment, keyword, def, variable, operator, string and number. |
| QA-P5A-02 (Low): S6-07 omitted the required tab-close action. | S6-07 now asserts toolbar wrapping, focuses and bounds-checks the real `.tab-close` at both widths, and activates it at 768 to prove the tab count decreases. The 1040 px overflow probe remains covered by the page-overflow assertion. |
| QA-P5A-03 (Low): duplicate-name checks were partial; error-row buttons lacked names. | S6-01 now asserts unique tab names, unique tab-close names, unique export-menu names and unique drawer-close names. Error-row copy/dismiss buttons received `aria-label`s; their dynamic inventory is explicitly deferred to S6-17 (P5-D), consistent with the S6-01 enumerated control set. |
| QA-P5A-04 (Low): record left `[DIFF CHECK PENDING]`. | Replaced with the verified `node --check`/`git diff --check` clean result. |

Informational findings: Ctrl+K is now exercised in S6-03 (the app already registered F1,
Ctrl+Shift+P and Ctrl+K); S6-05's live-region attributes remain as specified (announcement quality is
the documented non-claim); the S5-29 relocation was independently judged legitimate; thin contrast
margins were widened by the token changes.

Remediation evidence on app blob `d64e97f04e1fa28e49ad950cbb94ae6e88a7be8e` (SHA-256
`DB5F8C666EE5DB1B22035CCCEEF6DA3FDF359665C501A4F5C519062B44786D46`; 253,837 bytes / 6,298
CRLF / 6,299 lines): P5-A matrix **28/28** (expanded token-class contrast, tab-close activation,
unique tab/menu/drawer-close names and Ctrl+K); negative control on the byte-exact G4 app **28/28
failed**; stability `--repeat-each=5` **140/140** at `--workers=4`; full matrix **698/698** at
`--workers=3` on the clean rerun. Two intermediate `--workers=4` attempts were 690/698 with only
Firefox `fonts.gstatic.com` CORS console noise and/or 60 s CodeMirror boot timeouts (no assertion
executed); they were not counted as passes. Rollback **2/2**; `--list` **698 tests in 19 files**;
inline syntax **OK (206,769 chars)**; spec parse and scoped `git diff --check` clean.

### 1.9 P5-A auditor remediation (AUD-P5A-01…03)

Independent auditor decision `docs/audit/Notebook_Studio_Phase5A_Auditor_Decision.md` (commit
`bed48e1`) returned **APPROVE WITH FINDINGS** (Gate G5 still not declared). The two low findings were
fixed in this batch rather than deferred.

| Finding | Resolution |
| --- | --- |
| AUD-P5A-01 (Low): a repeated palette open (F1 while the palette is visible) rebound `paletteOpener` to the input, so Esc left focus on `BODY`. | `openCommandPalette()` now returns early when the dialog is already shown (refocusing the input) and never rebinds the opener. S6-03 now opens with F1, presses F1 again, then Esc and asserts focus returns to the real opener. |
| AUD-P5A-02 (Low): the record claimed export-menu Tab close returns focus to the trigger, while the shipped native behavior moves to the next control; no test pinned it. | The record wording is corrected (Esc restores the trigger; Tab closes and continues to the next control). New S6-01b pins arrows/Home/End, Esc restore to the trigger and Tab continuation to Run All. |
| AUD-P5A-03 (Informational): stale/overstated record wording (dark accent and decorative-SVG claim). | §1.2 now states the shipped `#5f62ec` accent and describes icon labelling accurately. |

Informational residuals AUD-P5A-04…07 are recorded: the live-identity guard remains a P5-E
obligation (S6-21/S6-22), S6-06's token loop has no expected-class pin, S6-07 infers tab scrolling
from `overflow-x`, accessibility-tree exposure for nested roles is not verified by DOM tests, and
duplicate-name uniqueness is fixture-based. None is a P5-A blocking failure.

Auditor-remediation evidence on app blob `5ad13720832330c68b487f99c0192e77b4364bdf` (SHA-256
`AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246`; 254,087 bytes / 6,304
CRLF / 6,305 lines): P5-A matrix **32/32** (including S6-01b and the repeated-open check); negative
control on the byte-exact G4 app **32/32 failed**; full matrix **702/702** at `--workers=3`; stability
`--repeat-each=5` **160/160** at `--workers=4`; rollback **2/2**; `--list` **702 tests in 19 files**;
inline syntax **OK (207,019 chars)**; spec parse (`node --check`) and scoped `git diff --check`
clean.

The independent auditor's two full-matrix attempts on its host were 690/702 and 699/702 with only
Firefox `fonts.gstatic.com` CORS console noise and/or 60 s CodeMirror boot timeouts (all 32 P5-A rows
passed; no assertion failures). The clean 702/702 above was independently reproduced by QA; neither
auditor attempt was counted as a pass, and the limitation is carried in the decision.


## 2. Batch P5-B — UI state matrix and containment (S6-08…S6-14)

### 2.1 Scope

Handoff §6 rows S6-08…S6-14: theme switching, Markdown render/edit states, inspector, package
installer, HTML preview sizing, CSS/HTML containment under theme/width changes, and long output/large
plot behavior. This batch adds tests and a test-only image fixture; it changes no shipped behavior.

### 2.2 Change register

| Area | Change |
| --- | --- |
| Shipped app | **Unchanged** from the P5-A auditor-remediation build: blob `5ad1372…`, SHA-256 `AE964E5C…`, 254,087 bytes / 6,304 CRLF / 6,305 lines. No storage/schema/Bus/export behavior changed. |
| Tests | Added `tests/phase5-b-ui-states.spec.js` (S6-08…S6-14, both browsers, `file://` + loopback HTTP, fresh contexts, no `.skip`/`.only`, no fixed sleeps). |
| Test fixture | Added `tests/fixtures/phase5-large-plot.png` (1600×900, 27,411 bytes) as the labeled large-plot data source for the Pyodide double. |

### 2.3 Behavior notes

- Theme switching updates `data-theme`, `np_theme`, body/editor/status colours, preserves editor
  content, tab focus and workspace scroll, and survives reload.
- Markdown rendering hides the editor only after a successful sanitized render; double-click restores
  the editor; rerunning collapses it again. Mermaid-looking fences remain ordinary code; DOMPurify
  strips scripts, event handlers, and (by policy) `input` elements, so task-list text remains but its
  checkbox is intentionally inert/absent.
- The inspector renders the empty state, then populated rows from the labeled Pyodide snapshot double;
  rows remain readable in both themes.
- The installer distinguishes empty input, pending (disabled/Installing), success (toast only after
  the install resolves), failure (explicit failure toast plus one logged error) and Enter submission.
- HTML preview height grows with content, accepts heights up to 20,000 px, and ignores (leaves the
  height unchanged for) larger, wrong-source or malformed messages. Preview content remains sandboxed
  without `allow-same-origin`; theme/width changes cannot reach host controls, and static export
  remains script-free.
- Long stdout scrolls inside `.cell-output` (`max-height: 480px`), and a 1600×900 plot is constrained
  to the output width; neither creates page-level horizontal overflow.

### 2.4 Tests added (`tests/phase5-b-ui-states.spec.js`)

| Row | Assertion |
| --- | --- |
| S6-08 | Theme toggles both ways; `data-theme`/`np_theme`, body/editor/status colours change; editor content, tab focus and workspace scroll survive; reload keeps the choice and edit. |
| S6-09 | Markdown heading/task text/code fence/mermaid fence/image render; scripts and event handlers are absent; editor collapses after render and returns on double-click; rerun updates output; theme change keeps it sanitized. |
| S6-10 | Inspector empty state, then populated `alpha`/`beta` rows with type/preview after refresh; overlapping refreshes are newest-wins; close restores focus; readable in dark and light. |
| S6-11 | Installer empty request, pending disabled state with no success before resolve, success only after resolve, explicit failure with exactly one logged error/no false success, and Enter submission; input stays focusable. |
| S6-12 | HTML preview grows with 900 px content; a 25,000 px message from the real frame is ignored; 20,000 px is accepted and 20,100 px is ignored; wrong-source and malformed messages do not resize; the CSS preview is fixed-height/scriptless; host scroll metrics stay usable. |
| S6-13 | Hostile CSS/HTML cannot change host background, hide/insert host controls, or gain same-origin; the CSS iframe applies the hostile style only inside and is scriptless; theme and 360/768 px width changes keep the host usable; export has no live script or marker. |
| S6-14 | 300-line stdout scrolls inside the output region; a 1600×900 plot is constrained to the output width; no page overflow at default or 360 px; export carries the fixture's validated base64 image and no script. |

### 2.5 Evidence

- P5-B matrix: **28/28 passed** (7 rows × 2 origins × 2 browsers).
- Prior-batch control (P5-A final, blob `5ad1372…`, hash-verified CRLF copy): **28/28 passed**.
  This is expected for a test-only batch: P5-B changes no shipped behavior, so the new rows lock the
  P5-A UI state rather than discriminate an app change.
- Stability (`--repeat-each=5`): **140/140 passed** at `--workers=4`.
- Full matrix: **730/730 passed** at `--workers=3`; `--list`: **730 tests in 20 files**; inline
  syntax: **OK (207,019 chars)**.
- Spec parse (`node --check`) and scoped `git diff --check`: clean.

### 2.6 Limitations and non-claims

- The large plot is a real 1600×900 PNG supplied through a labeled Pyodide double; no real
  matplotlib runtime is downloaded. The installer is a labeled micropip/Pyodide double.
- Preview resize messages are synthesized from the real sandboxed iframe; the true OS/browser
  rendering of arbitrary user content remains outside the matrix.
- Task-list checkboxes are intentionally stripped by the fail-closed sanitizer; task text is retained.
  Mermaid/MathJax rendering is not implemented or claimed.
- Theme persistence is scoped to `np_theme`; workspace scroll is asserted for the `.workspace`
  container, not every nested output region.

### 2.7 P5-B QA remediation (QA-P5B-01…06)

Independent QA report `docs/audit/Notebook_Studio_Phase5B_QAQC.md` (commit `3d90ed2`) returned
**PASS WITH FINDINGS**. The coder strengthened the rows; the shipped app remains byte-identical.

| Finding | Resolution |
| --- | --- |
| QA-P5B-01: S6-10 omitted close/focus-restore and newest-wins. | S6-10 now issues overlapping refreshes (slow then fast snapshot), asserts only the newest rows remain, closes the drawer and asserts focus returns to the toggle. |
| QA-P5B-02 (Medium): S6-11 did not assert no success before the install resolves. | S6-11 asserts the toast never says “Package installed” while held, and the failure path asserts exactly one new logged error. |
| QA-P5B-03: S6-13 lacked 768 px and the CSS path was vacuous. | S6-13 resolves the real CSS iframe, asserts its document has the hostile background and zero scripts, and repeats containment at 768×1024. |
| QA-P5B-04: S6-12 lacked CSS/plot sizing and the exact clamp boundary; wording was inaccurate. | S6-12 now runs a CSS cell (fixed 180 px scriptless preview), checks the 20,000 px accept / 20,001 px reject boundary, and asserts host scroll metrics. The record says “ignored, height unchanged”, not “clamped”. |
| QA-P5B-05: S6-08 colour claim exceeded the assertions. | S6-08 now measures the status text colour as well; the record states body/editor/status colour. |
| QA-P5B-06 (Informational): S6-14 export check was shape-level. | S6-14 asserts the fixture's base64 prefix in the export and repeats long-output/plot containment at 360 px. |

No test was weakened, skipped or relaxed; no fixed sleeps. Evidence after the changes:
P5-B matrix **28/28**; prior-batch control **28/28**; stability **140/140**; full matrix **730/730**
at `--workers=2` on the clean rerun (two `--workers=3` attempts were 727/730 with three Firefox 60 s
CodeMirror boot timeouts and no assertion executed; they were not counted as passes); rollback
**2/2**; `--list` **730 tests in 20 files**; inline syntax **OK (207,019 chars)**; spec parse and
scoped `git diff --check` clean.

Second QA-remediation pass (mutant-strength): S6-10 now records every inspector render through a
MutationObserver and asserts the slow snapshot never appears (not only the final rows); S6-11 holds
the `loadPyodide` promise itself and asserts no success before the runtime resolves, in addition to the
held micropip install; S6-12 raises the rejected boundary to 20,100 px so it exceeds the 3 px resize
deadband; S6-13 also asserts the CSS iframe has an empty (no `allow-*`) sandbox. Final evidence on
these spec bytes: P5-B matrix **28/28**; prior-batch control **28/28**; stability **140/140**; full
matrix **730/730** at `--workers=2`; rollback **2/2**; `--list` **730 tests in 20 files**; inline
syntax **OK (207,019 chars)**; spec parse and scoped `git diff --check` clean.

## 3. Batch P5-C — dependency resilience and CI (S6-15, S6-16, S6-19)

### 3.1 Scope

Handoff §7: a visible, non-destructive failure when the essential CodeMirror CDN is missing; an exact
dependency inventory with pinned versions and an evaluated SRI/CSP decision; and CI that runs the
inline syntax check plus the full Chromium + Firefox suite.

### 3.2 Change register (`scripts/notebook-studio.html`, workflow)

| Area | Change |
| --- | --- |
| Boot guard | At the top of the application IIFE, `typeof window.CodeMirror === 'undefined'` shows `#dependencyFailure` and returns **before** `loadState()`, editor creation, storage access or any app binding. On failure the panel takes focus, the remaining body children become `inert`/`aria-hidden`, and Tab stays on the panel. |
| Dependency panel | New `role=alert` overlay with an explicit message: CodeMirror could not load, network access is required on first load, no notebook was opened and browser storage was not modified, reload when available. No offline claim. |
| CSS | Panel/card tokens use the existing theme variables; no new dependency. |
| Workflow | `.github/workflows/playwright.yml` now runs `node tests/check-inline-syntax.mjs` and the full `npx playwright test` suite (Chromium + Firefox), still uploads `playwright-report/`. |

No storage key, schema version, Studio Bus contract, output persistence, export format or runtime
dependency was changed. The panel is static markup plus the existing inline script.

### 3.3 Dependency inventory and behavior notes

- The guard runs synchronously after the CDN script tags and before `loadState()`. If CodeMirror
  loaded, behavior is unchanged. On failure the panel takes focus, the rest of the document becomes
  `inert`/`aria-hidden`, and Tab stays on the panel.
- The blocked-CDN fixture aborts the whole `codemirror/**` set (core, modes, addons) so no mode script
  runs against an undefined global; the app itself throws no page error, and every remaining console
  error is correlated to a blocked CodeMirror URL rather than accepted by a loose substring.
- Storage is byte-identical after the guard: an instrumented `localStorage.setItem` records **zero**
  app writes, `np_theme`/`np_layout_width` are absent and `np_notebook_state` is unchanged; reloading
  with the CDN restored boots the seeded notebook.
- Pinned inventory and the SRI/CSP decision are documented in the trust model §7.3–§7.5; SRI and a
  top-level CSP are **not adopted** in this phase because the required whole-file hashing/CORS and
  inline-script CSP would add a separate `file://` portability risk. No dependency was upgraded.
- CI execution on GitHub Actions is **environment-blocked** here (no GitHub Actions runner in this
  environment); the workflow file and the same local commands are verified, and the limitation is
  recorded rather than counted as a pass.

### 3.4 Tests added (`tests/phase5-c-dependency-ci.spec.js`)

| Row | Assertion |
| --- | --- |
| S6-15 | Source order puts the CodeMirror guard before `loadState()`. With `**/codemirror/**` aborted, the dependency panel is visible with the required truthful text, owns focus, makes the background inert and keeps Tab on it; no CodeMirror/notebook DOM exists; an instrumented storage wrapper records zero app writes and `localStorage` has only the seeded byte-identical key; no page error, and every console error correlates to a blocked CodeMirror URL. Restoring the route and reloading boots the seeded notebook and hides the panel. |
| S6-16 | The app contains the boot guard and panel markers; the exact external tag URL set and every HTTPS reference in the file match the pinned allowlist (no new/unpinned host or version); the Pyodide/sql.js lazy loader strings are pinned too; no SRI attributes and no top-level CSP meta (two intentional `srcdoc` CSPs are counted); trust model and record pin the inventory and the exact “evaluated but not adopted” decision text. |
| S6-19 | The workflow contains the inline-syntax command, a full `npx playwright test` (not a spec subset), Chromium + Firefox installation, artifact upload and report path; the record marks live CI as environment-blocked. |

### 3.5 Evidence

- P5-C matrix: **8/8 passed** (S6-15 × 2 origins × 2 browsers + S6-16/S6-19 static guards).
- Prior-batch control (P5-B final app, blob `5ad1372…`, hash-verified CRLF copy): **6 failed / 2 passed**
  — S6-15 4/4 failed (no panel/guard), S6-16 2/2 failed (no guard markers), S6-19 2/2 passed (the
  workflow is current). No timeouts; every failure is an assertion.
- Stability (`--repeat-each=5`, P5-C spec): **40/40 passed**.
- Full matrix: **738/738 passed** at `--workers=2` (16.4 min), including rollback **2/2**;
  `--list`: **738 tests in 21 files**; inline syntax: **OK (208,160 chars)**; spec parse
  (`node --check`) and scoped `git diff --check`: clean.

### 3.6 Limitations and non-claims

- The blocked-CDN fixture is a labeled route abort of the CodeMirror asset set, not a real offline
  machine; true CDN-denied operation stays outside the matrix.
- Fonts and optional libraries are not blocked in S6-15; their fail-closed/lazy errors remain covered
  by earlier phases.
- CI was not executed on GitHub in this environment; only the committed workflow and the equivalent
  local commands are verified.
- **Partial core-only CDN failure:** if only `codemirror.min.js` is missing while modes/addons still
  load, the panel shows, the background is inert and storage is untouched, but those third-party mode
  scripts throw `CodeMirror is not defined` page errors before the inline guard can run. The app still
  fails closed; S6-15 intentionally aborts the whole `codemirror/**` set, so this partial-failure noise
  is a documented limitation rather than an app error.

### 3.7 P5-C QA remediation (QA-P5C-01…07)

Independent QA report `docs/audit/Notebook_Studio_Phase5C_QAQC.md` (commit `a213b6a`) returned
**PASS WITH FINDINGS**. The actionable items were remediated; the shipped behavior change is limited
to the failure panel's focus/inert handling.

| Finding | Resolution |
| --- | --- |
| QA-P5C-01 (Low): S6-15 proved final storage equality, not guard placement/no-write. | S6-15 now asserts the guard's source index precedes `loadState()`, and seeds/instruments `localStorage.setItem` in one init script; a mutant that writes and removes `np_theme` or rewrites state records a write and fails. |
| QA-P5C-02 (Low): console allowlist was substring-based. | Every console error must now correlate (message text or location URL) to a CodeMirror URL, and at least one CodeMirror request must have failed; an injected “Failed to load resource” app error fails. |
| QA-P5C-03 (Low): S6-16 pinned only a subset. | S6-16 now asserts the exact 19-URL tag set and that every HTTPS reference in the file stays in the pinned allowlist; changing an unlisted mode version (e.g. xml 5.65.17) fails. |
| QA-P5C-04 (Low): the decision check was marker-only. | S6-16 pins the exact “evaluated but not adopted” text plus “separate, separately tested work”, and rejects an uppercase ADOPTED claim near SRI/CSP in both trust model and record. |
| QA-P5C-05 (Informational): CSP count comment was inaccurate. | The spec now counts the two intentional `srcdoc` CSPs (CSS preview and JS runner) and still asserts no top-level CSP. |
| QA-P5C-06 (Low): the failure panel was not modal; Tab reached dead controls. | The boot guard now focuses the panel, marks the other body children `inert`/`aria-hidden`, and traps Tab on the panel; S6-15 asserts focus/inert/Tab. |
| QA-P5C-07 (Informational): “no runner/network” wording. | Record §3.3 now says there is no GitHub Actions runner in this environment; network availability is not misstated. |

No test was weakened, skipped or relaxed; no fixed sleeps. Evidence on app blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
6,374 lines): P5-C matrix **8/8**; prior-batch control **6 failed / 2 passed** (S6-15 4/4, S6-16 2/2,
S6-19 2/2; no timeouts); stability **40/40**; full matrix **738/738** at `--workers=2` (16.4 min)
including rollback **2/2**; `--list` **738 tests in 21 files**; inline syntax **OK (208,160 chars)**;
spec parse and scoped `git diff --check` clean.

### 3.8 P5-C auditor remediation (AUD-P5C-01…06)

Independent auditor decision `docs/audit/Notebook_Studio_Phase5C_Auditor_Decision.md` (commit `55a7d55`)
returned **APPROVE WITH FINDINGS**. The actionable depth items were closed; AUD-P5C-01 is documented.

| Finding | Resolution |
| --- | --- |
| AUD-P5C-01 (Low): core-only failure still throws mode-script page errors. | Documented in §3.6 and trust model §7.4 as a partial third-party failure: the panel/storage/inert contract still holds, but mode-script errors cannot be suppressed from the inline app. S6-15 keeps the whole-set abort. |
| AUD-P5C-02 (Low): no-write proof wrapped only `setItem`. | S6-15 now records `setItem`, `removeItem` and `clear`, and asserts zero recorded operations. The static guard proof now requires only comments/whitespace between `'use strict';` and the guard and puts the guard before any `localStorage` access. |
| AUD-P5C-03 (Low): inert check accepted one sibling. | S6-15 now requires every non-panel, non-script body child to be `inert` and `aria-hidden="true"`. |
| AUD-P5C-04 (Low): the panel's no-offline claim was not negative-pinned. | S6-15 asserts the panel text does not contain `offline`. |
| AUD-P5C-05 (Informational): tag arrays were sorted; SRI regex was narrow. | S6-16 now asserts the exact tag order (core before modes/addons) and uses a quote/space-tolerant SRI regex; the prefix allowlist is retained and documented. |
| AUD-P5C-06 (Informational): textual console correlation. | S6-15 now requires each console error's location URL to be a CodeMirror URL, or the exact pinned CodeMirror tag URL in the text. |

Evidence on the unchanged app blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
6,374 lines): P5-C matrix **8/8**; prior-batch control **6 failed / 2 passed**; stability **40/40**;
full matrix **738/738** at `--workers=2` (13.5 min) including rollback **2/2**; `--list` **738 tests
in 21 files**; inline syntax **OK (208,160 chars)**; spec parse and scoped `git diff --check` clean.

## 4. Batch P5-D — control inventory, permissions and Mermaid decision (S6-17, S6-18, S6-20)

### 4.1 Scope

Handoff §8: an automated control inventory whose documented table matches the source; an inventory of
denied permissions/fallbacks that behaves per the Phase 1/4 contracts and requests no new permission;
and a documented Mermaid/MathJax decision (not implemented; separate approval) with a mermaid-looking
fence still rendering as code and no new console error.

### 4.2 Change register

| Area | Change |
| --- | --- |
| Shipped app | **Unchanged** from the P5-C final build: blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256 `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes / 6,373 CRLF / 6,374 lines. No permission, rendering feature or dependency was added. |
| Tests | Added `tests/phase5-d-inventory-permissions.spec.js` (S6-17 runtime inventory, S6-18 denial inventory + clipboard denial, S6-20 Mermaid render/no-error, plus static docs/source guards), both browsers, `file://` + loopback HTTP, no `.skip`/`.only`, no fixed sleeps. |
| Docs | Trust model §8.1 control inventory, §8.2 permission/denial inventory, §8.3 Mermaid/MathJax decision; this record section. |

### 4.3 Behavior notes

- Every interactive control that participates in the Tab order (toolbar, tabs, quick-add, installer,
  cell actions, export menu, drawers, status, palette) has a non-empty accessible name, a role and a
  non-negative tab index (a real Tab stop, not merely a successful `focus()`); roving tab items and
  listbox options are intentional exceptions. Dynamic controls are checked after the UI creates them
  (tab close buttons, export menu items, cell actions, palette options, error-row copy/dismiss); every
  static interactive-role control id is a subset of the documented inventory.
- No new browser permission is requested. Storage, clipboard, open/save pickers and downloads keep
  their Phase 1/4 denial contracts; the S6-18 static guard rejects permission APIs the app does not
  use (notifications, geolocation, camera/mic, display capture, persistent storage, directory picker,
  Permissions API).
- Mermaid/MathJax are not implemented: `mermaid` fences render as code, no Mermaid/MathJax asset or
  global is loaded, and their absence produces no console error. Any parity feature is separate,
  separately approved work.

### 4.4 Tests added (`tests/phase5-d-inventory-permissions.spec.js`)

| Row | Assertion |
| --- | --- |
| S6-17 | On file:// and loopback HTTP in both browsers: every documented static control is present, visible, has a non-empty accessible name, a role and a non-negative tab index (a real Tab stop); run/lang/action controls, drawer regions, the tablist label, the live error-count span, the palette overlay/inner dialog/listbox and the hidden file input have their exact role/label attributes; tabs/close, export menu items, palette combobox/options, cell actions and error-row copy/dismiss are checked after creation, including their tab indexes; no positive `tabindex`; the trust-model inventory table contains every selector/id the scan covers, and every static interactive-role source control id is in that documented set. |
| S6-18 | A denied `navigator.clipboard.writeText` receives exactly the cell source, reports `Copy failed: …` (or unavailable) without a page error, logs the failure and shows it in the error-log row; the source requests no permission API outside the documented inventory (notifications/geolocation/media/display/share/USB/serial/Bluetooth/HID/wake lock/credentials/persistent storage/directory picker/Permissions API/clipboard read) and the only `navigator.*` surface is `clipboard`; the documented permission/denial inventory is present. |
| S6-20 | A Markdown cell with a `mermaid` fence renders `<pre><code>graph TD; A-->B</code></pre>`, creates no `.mermaid`/`.katex`/`.mjx-container` DOM, defines no Mermaid/MathJax/Katex global, requests no Mermaid/MathJax/Katex asset, produces no console/page error mentioning them, and the source loads no such asset; the trust model documents “not implemented / separate approval”. |

### 4.5 Evidence

- P5-D matrix: **12/12 passed** (S6-17, S6-18, S6-20 × `file://`/HTTP × Chromium/Firefox).
- Non-vacuity mutants (temp app copies under `%TEMP%`, no tracked file edited): a positive
  `tabindex="2"` made S6-17 fail 4/4; a `void navigator.permissions;` line made S6-18 fail 4/4;
  a `/* mermaid */` marker made S6-20 fail 4/4. The temp files were removed.
- Prior-batch control: the shipped app is byte-identical to the P5-C final build
  (`84342be6…`), so a P5-C-final control is the candidate itself and passes 12/12 by construction;
  test strength is demonstrated by the mutants above rather than by a byte-identical control.
- Stability (`--repeat-each=5`, P5-D spec): **60/60 passed** (43.4 s).
- Full matrix: **750/750 passed** at `--workers=2` (14.0 min), including rollback **2/2**;
  `--list`: **750 tests in 22 files**; inline syntax: **OK (208,160 chars)**; spec parse
  (`node --check`) and scoped `git diff --check`: clean.
- Shipped-app identity re-verified unchanged: blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`,
  SHA-256 `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes /
  6,373 CRLF / 6,374 lines.

### 4.6 Limitations and non-claims

- The inventory is a DOM/Playwright subset, not a complete accessibility-tree or AT audit; status/live
  elements are intentionally not focus targets.
- Denial behavior is exercised with labeled API-boundary doubles (clipboard here; storage/pickers in
  Phase 1/4), not real OS permission prompts; real network denial is outside the matrix.
- The Mermaid decision is “not implemented”, not a rendering-parity claim; a future Mermaid/MathJax
  feature requires separate approval, a pinned dependency and its own threat analysis.

### 4.7 P5-D QA remediation (QA-P5D-01…07)

Independent QA report `docs/audit/Notebook_Studio_Phase5D_QAQC.md` (commit `4c90db7`) returned
**PASS WITH FINDINGS**. All findings were addressed; the shipped app is unchanged.

| Finding | Resolution |
| --- | --- |
| QA-P5D-01 (Medium): the §8.1 palette row attributed `aria-labelledby`/dialog to `#commandPaletteModal`, which is `role=presentation`; the dialog is the child `.cmd-palette`. | Trust model §8.1 now has separate overlay (`#commandPaletteModal`, presentation) and dialog (`.cmd-palette`, `role=dialog`, `aria-modal=true`, `aria-labelledby=cmdPaletteLabel`) rows, plus the labelled listbox; S6-17 asserts those exact attributes and the non-empty label. |
| QA-P5D-02 (Low): the inventory was one-directional; an added undocumented control passed. | S6-17 now extracts every static `button/input/select/textarea` id from the pre-script markup and requires each to be in the documented id set, in addition to the existing doc-wide marker check. |
| QA-P5D-03 (Low): run/lang names/roles and drawer/palette containers were not checked; `focus()` is not a Tab stop. | S6-17 asserts run/lang name/role and a non-negative tab index, inspector/error-log region roles and labels, palette overlay/dialog/list attributes, and the hidden file input's type/name; static controls require `tabIndex >= 0`. |
| QA-P5D-04 (Low): §8.2 storage evidence cited the Studio Bus rows S5-17…S5-22. | §8.2 now cites only Phase 1 N1-10 (quota) and FAIL-9 (recovery-key write denied). |
| QA-P5D-05 (Low): the permission guard was a short denylist. | S6-18 now rejects notifications, geolocation, media devices, capture, share, USB/serial/Bluetooth/HID/wake lock/credentials, persistent storage, directory picker, Permissions API and clipboard read, and adds a positive allowlist that the only `navigator.*` surface is `clipboard`. |
| QA-P5D-06 (Informational): the clipboard payload and log-row text were not checked. | S6-18 records the denied `writeText` payload and requires it to equal the cell source; it opens the error log and requires a `Copy failed` row. |
| QA-P5D-07 (Informational): only `.mermaid`/`.katex` were checked. | S6-20 also requires no `.mjx-container`, no `window.mermaid`/`window.MathJax`/`window.katex`, and no Mermaid/MathJax/Katex request URL. |

Evidence on the unchanged app blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
6,374 lines): P5-D matrix **12/12**; QA-survivor mutants each failed 4/4 (undocumented static control,
`tabindex="-1"`, nameless run button, `new Notification`, added `.mjx-container`); stability **60/60**
(49.2 s); full matrix **750/750** at `--workers=2` (14.1 min) — an earlier attempt was 748/750 from
Firefox `fonts.gstatic.com` CORS console noise in Phase 5-A S6-07 and was not counted; rollback
**2/2**; `--list` **750 tests in 22 files**; inline syntax **OK (208,160 chars)**; spec parse and
scoped `git diff --check` clean.

### 4.8 P5-D QA closure hardening (QA-P5D-02/03/05 residuals)

The QA closure addendum (`docs/audit/Notebook_Studio_Phase5D_QAQC.md`, commit `05a78a0`) returned
**PASS WITH FINDINGS** with one open sub-item and two optional residuals; all three were closed:

- S6-17 asserts `#pkgInstallInput` carries a non-empty `aria-label` (the documented name source), not
  merely the placeholder fallback. A mutant that removes the attribute fails 4/4.
- The reverse inventory also extracts static `role="button"` controls with an id and requires each to
  be documented; an added `<div role="button" id="btnUndocumented2">` fails 4/4.
- The permission guard rejects `new window.Notification` / `window.Notification` and bracket
  `navigator['share'|'permissions'|…]` access; a `navigator['share']` + `new window.Notification`
  mutant fails 4/4.

Evidence after the closure hardening, on the unchanged app blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
6,374 lines): P5-D matrix **12/12**; installer-label, role=button and bracket/window.Notification
mutants each failed **4/4**; stability **60/60** (46.5 s); full matrix **750/750** at `--workers=2`
(14.1 min); rollback **2/2**; `--list` **750 tests in 22 files**; inline syntax **OK (208,160 chars)**;
spec parse and scoped `git diff --check` clean.

### 4.9 P5-D auditor remediation (AUD-P5D-01…04)

Independent auditor decision `docs/audit/Notebook_Studio_Phase5D_Auditor_Decision.md` (commit
`639cc06`) returned **APPROVE WITH FINDINGS**. The coverage/documentation items were closed:

| Finding | Resolution |
| --- | --- |
| AUD-P5D-01 (Low): the Tab-stop proof covered only static controls; a `tabindex="-1"` on a dynamic export/cell/drawer/error control passed. | S6-17 now asserts `tabIndex >= 0` for tab-close buttons, cell actions, export menu items, drawer buttons and error-row buttons; the trust/record wording scopes the claim to controls in the Tab order and names roving tabs/listbox options as intentional exceptions. |
| AUD-P5D-02 (Low): the reverse inventory covered only four tags plus double-quoted `role="button"`. | S6-17 now requires every static element with an explicit interactive role or an implicit interactive-tag role (`a[href]`, `summary`, form controls) and an id to be documented; the four export item ids were added to the inventory. |
| AUD-P5D-03 (Informational): `#tabsList`’s label and `#statusErrorText` were documented but not asserted/listed. | S6-17 asserts `#tabsList` `aria-label="Notebooks"` and `#statusErrorText` role/`aria-live`; both are in trust model §8.1. |
| AUD-P5D-04 (Informational): bracket `window['Notification']` / computed `navigator[k]` shapes were not caught. | S6-18 now rejects any computed/optional-chaining `window`/`navigator`/`globalThis` access, including bracket `window['Notification']`. |

Evidence after the auditor remediation, on the unchanged app blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
6,374 lines): P5-D matrix **12/12**; dynamic-export-tabindex, undocumented-menuitem, tablist-label
and bracket-window-reference mutants each failed **4/4**; stability **60/60** (41.2 s); full matrix
**750/750** at `--workers=2` (13.6 min); rollback **2/2**; `--list` **750 tests in 22 files**; inline
syntax **OK (208,160 chars)**; spec parse and scoped `git diff --check` clean.

### 4.10 P5-D QA closure residuals (implicit roles, tab-close, computed permissions)

The QA auditor-remediation closure addendum (`docs/audit/Notebook_Studio_Phase5D_QAQC.md`, commit
`4fc37fb`) returned **PASS WITH FINDINGS** with one open sub-item and two residuals; all were closed:

- S6-17 now derives implicit interactive roles (`a[href]` → link, `summary` → button, form controls)
  as well as explicit roles, so an added `<a id="linkUndocumented" href="#">` fails 4/4.
- `#tabsList .tab-close` buttons now require `tabIndex >= 0`; a tab-close `tabindex="-1"` fails 4/4.
- S6-18 rejects any computed/optional-chaining `window`/`navigator`/`globalThis` access; computed
  `window[k]` and optional `navigator?.share` mutants each fail 4/4.

Evidence after the QA closure, on the unchanged app blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
6,374 lines): P5-D matrix **12/12**; tab-close, implicit-link, computed-window and optional-navigator
mutants each failed **4/4**; stability **60/60** (41.2 s); full matrix **750/750** at `--workers=2`
(13.6 min); rollback **2/2**; `--list` **750 tests in 22 files**; inline syntax **OK (208,160 chars)**;
spec parse and scoped `git diff --check` clean.

## 5. Batch P5-E — static guards, docs and final package (S6-21…S6-24)

### 5.1 Scope

Handoff §9: source guards for the Phase 5 accessibility/dependency/CI invariants and the unchanged
Phase 1–4 boundaries; a docs/identity/Gate-G5 map; spec hygiene over every `tests/phase5-*.spec.js`;
and the final package evidence with byte-exact controls. This batch adds tests and documentation only;
the shipped app is unchanged.

### 5.2 Change register

| Area | Change |
| --- | --- |
| Shipped app | **Unchanged** from the P5-D final build: blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256 `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes / 6,373 CRLF / 6,374 lines. |
| Tests | Added `tests/phase5-e-static-guards.spec.js` (S6-21 source guards, S6-22 docs/identity/G5 map, S6-23 spec hygiene, S6-24 final-package evidence). |
| Docs | This section; the trust model Phase 5 sections already record the accessibility subset, dependency/decision inventory and non-claims. |

### 5.3 Static guards and spec hygiene (S6-21, S6-23)

- S6-21 freezes representative source markers for the Phase 5 contract (tablist/tab roving model,
  palette focus trap/restore, drawer semantics, live regions, inert panel, media queries, CodeMirror
  boot guard, workflow syntax+full suite); the runtime behavior itself is covered by S6-02/S6-03/
  S6-04. It also pins the unchanged storage keys/`SCHEMA_VERSION = 1` and the selected Phase 1–4
  invariants (document/Jupyter formats, Studio Bus v2 limits, run commit gate, disposal, Pyodide
  queue, SQL cap, JS/Pyodide timeouts, no output persistence, no test hooks, no Mermaid/MathJax).
- S6-23 requires every `tests/phase5-*.spec.js` to be free of `.skip`/`.only`/`test.fixme`/
  `waitForTimeout(` and requires all rows S6-01…S6-24 to be exercised by at least one Phase 5 spec.

### 5.4 Final package identity

| | Blob (git) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Live P5-E final | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` | 256,613 | 6,373 | 6,374 |

### 5.5 Final package evidence

- Full matrix: **758/758 passed** at `--workers=2` (13.1 min), including rollback **2/2**.
- Stability (`--repeat-each=5`, P5-E spec): **40/40 passed**.
- Rollback: **2/2 passed**; `--list`: **758 tests in 23 files**.
- Inline syntax: **OK (208,160 chars)**; spec parse and scoped `git diff --check`: clean.
- G4 negative control (byte-exact G4 app via `NB_APP_PATH`): **S6-21 2/2 and S6-22 2/2 failed**
  (4 failed / 4 passed; S6-23/24 remain green), confirming the guards are non-vacuous.
- Identity: the live app is byte-identical to the P5-D final build (row above).
- Byte-exact controls: G4 `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` / `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` / 241,891 bytes;
  P5-A final `5ad13720832330c68b487f99c0192e77b4364bdf` / `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` / 254,087 bytes;
  P5-C final `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` / `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` / 256,613 bytes.

### 5.6 Gate G5 map (auditor only)

Gate G5 status: DECLARED

Gate G5 was declared by the independent auditor
(`docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md`, commit `8666807`) for the tested scope;
the coder and QA do not declare it. The map:

| Row | Guard / evidence |
| --- | --- |
| S6-21 | `tests/phase5-e-static-guards.spec.js` source invariants |
| S6-22 | live identity, record/trust markers, unchanged plan, G5 status |
| S6-23 | Phase 5 spec hygiene and all-row coverage |
| S6-24 | final package evidence and byte-exact controls |

### 5.7 Limitations and non-claims

- The guards are static/source and documentation assertions; runtime behavior remains covered by the
  P5-A…P5-D specs on Chromium + Firefox (`file://` + loopback HTTP).
- S6-23 row coverage is substring presence over spec text and its skip/sleep scan is literal (not
  AST-aware); a docs mutant of §5.4/§5.5 is not exercised without tracked-doc writes — the
  app-identity half is exercised by `EXPECTED_APP` and the G4 control.
- Scope remains the committed browser/origin matrix; WebKit, real OS pickers, real
  Pyodide/matplotlib/sql.js and true CDN-denied operation stay outside it.
- No accessibility-conformance claim, no offline claim, no SRI/CSP adoption and no Mermaid/MathJax
  feature is added by this batch.

### 5.8 Tests added (`tests/phase5-e-static-guards.spec.js`)

| Row | Assertion |
| --- | --- |
| S6-21 | Phase 5 accessibility/dependency/CI markers and the selected Phase 1–4 invariants are present; no test hooks/skips/Mermaid assets. |
| S6-22 | The `### 5.4` table pins the live identity; the record names all five batches and every S6 row; the G5 status matches the presence/absence of an affirmative independent decision; the plan blob/SHA are unchanged; trust §7/§8 markers and dependency pins are present. |
| S6-23 | Every `tests/phase5-*.spec.js` is free of `.skip`/`.only`/`test.fixme`/`waitForTimeout(`; all S6-01…S6-24 appear across the Phase 5 specs. |
| S6-24 | `### 5.5` records full matrix/stability/rollback/`--list`/inline/diff, the live identity and the byte-exact G4/P5-A/P5-C controls; no `PENDING` remains. |

### 5.9 P5-E QA remediation (QA-P5E-01…06)

Independent QA report `docs/audit/Notebook_Studio_Phase5E_QAQC.md` (commit `1e0228d`) returned
**PASS WITH FINDINGS**. The optional hardening was applied:

| Finding | Resolution |
| --- | --- |
| QA-P5E-01 (Low): the G5 flip trusted a file-existence/marker check and missed the “Gate G5 is DECLARED” phrasing. | S6-22 accepts both `Gate G5: DECLARED` and `Gate G5 is DECLARED`, requires auditor/decision provenance markers in the decision document, and still requires `NOT DECLARED` absent an affirmative decision. The auditor remains the only authority; this is an audit-process control, not authentication. |
| QA-P5E-02 (Informational): identity was live-vs-record only. | `EXPECTED_APP` now freezes the final blob/SHA-256/bytes/CRLF/lines in the spec, and the live identity must equal it as well as the record §5.4 row. |
| QA-P5E-03 (Informational): “freezes” overstated the marker scope. | Record §5.3 now says representative source markers; runtime behavior is covered by S6-02/S6-03/S6-04. |
| QA-P5E-04 (Informational): values were not pinned. | S6-24 requires `758/758`, `40/40`, `2/2` and `208,160` in `### 5.5`, and its `PENDING` scan is case-insensitive. |
| QA-P5E-05/06 (Informational): row coverage is substring presence and docs mutants need repo writes. | Accepted and recorded as limitations; all 24 rows have real test titles, the skip/sleep scan is literal, and the app-identity half is exercised by the G4 control. |

Evidence after the QA remediation, on the unchanged app blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
6,374 lines): P5-E matrix **8/8**; G4 negative control **4 failed / 4 passed** (S6-21 2/2, S6-22
2/2; S6-23/24 green); stability **40/40** (5.2 s); full matrix **758/758** at `--workers=2`
(12.7 min); rollback **2/2**; `--list` **758 tests in 23 files**; inline syntax **OK (208,160 chars)**;
spec parse and scoped `git diff --check` clean.

### 5.10 P5-E QA closure polish (QA-P5E-04 residual / G5 phrase)

The QA closure addendum (`docs/audit/Notebook_Studio_Phase5E_QAQC.md`, commit `f8ae500`) returned
**PASS WITH FINDINGS** with no blockers. The final polish:

- S6-24 now pins the unique `Rollback: **2/2 passed**` marker plus `758/758 passed`, `40/40 passed`
  and `208,160`; removing the rollback value can no longer be masked by the G4-control `2/2` text.
- S6-22 treats any affirmative `Gate G5: DECLARED` / `Gate G5 is DECLARED` as authoritative even if
  the same decision mentions a historical `NOT DECLARED`, so the auditor's final decision cannot be
  vetoed by its own history. Non-affirmative decisions still leave the record `NOT DECLARED`.
- Record §5.7 records the QA-P5E-05/06 residuals (substring row coverage; literal skip/sleep scan;
  docs mutants need tracked-doc writes).

Evidence after the closure polish, on the unchanged app blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
6,374 lines): P5-E matrix **8/8**; G4 negative control **4 failed / 4 passed**; stability **40/40**
(4.7 s); full matrix **758/758** at `--workers=2` (13.1 min); rollback **2/2**; `--list` **758 tests
in 23 files**; inline syntax **OK (208,160 chars)**; spec parse and scoped `git diff --check` clean.

### 5.11 Gate G5 declaration

The independent auditor declared **Gate G5: DECLARED** in
`docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md` (commit `8666807`) for the tested scope:
the shipped app (blob `84342be6…`, SHA-256 `7220600B…`, 256,613 bytes / 6,373 CRLF / 6,374 lines),
Chromium + Firefox on `file://` + loopback HTTP, all rows S6-01…S6-24, the 758-test matrix,
stability/rollback/list/inline evidence, the G4 control and the frozen identity. Not covered: WebKit,
real OS pickers/permissions, real Pyodide/matplotlib/sql.js, true CDN-denied operation, live GitHub
Actions, full WCAG/AT conformance, SRI/CSP adoption and Mermaid/MathJax rendering.

The record status and §5.6 were updated to `DECLARED` after the decision; the P5-E guard rerun is
the required handoff, not new evidence. The auditor, not the coder or QA, declared the gate.
