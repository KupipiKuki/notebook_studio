# Notebook Studio — Phase 5 P5-B independent auditor decision

Auditor: independent (spawned reviewer; not the P5-B coder, the QA/QC reviewer or any prior-phase
auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`39610ad79a7ca1d690b6b715d30d2a9f42ed5580` ("QA: Phase 5B final closure"), on top of `1ef5616`
(mutant-strength follow-up), `035f3f8` (QA closure, partial), `e66b1b8` (first remediation),
`3d90ed2` (QA report, PASS WITH FINDINGS), `4fecf2f` (P5-B coder batch) and `4a9f9e0` (P5-A auditor
decision amendment). `origin/wp/phase1` is `07630d4` (Phase 4/early-Phase-5 push). The working tree
was clean at the start and end of the audit; the only repository change made by this review is this
report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §8 and Gate G5;
`docs/remediation/Notebook_Studio_Phase5_Handoff.md` §6 and §10 (including the P5-A addendum);
`docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` §2 (including §2.7);
`docs/audit/Notebook_Studio_Phase5B_QAQC.md` (the base report and all three addenda);
`docs/audit/Notebook_Studio_Phase4F_Auditor_Decision.md` (style/scope precedent);
`tests/phase5-b-ui-states.spec.js`, `tests/helpers.js`, `tests/fixtures/phase5-large-plot.png`; and the
P5-B cycle-log entries.

**P5-B decision: APPROVE WITH FINDINGS.** This is a genuinely test-only batch: the shipped app is
byte-identical to the P5-A final build, every required command reproduces green on an isolated
run, the prior-batch control is a legitimate test-only lock, and independent temporary mutants show the
remediated rows are non-vacuous. No application defect is found and no test is skipped, weakened or
fixed-slept. The findings are narrow coverage/wording residuals against handoff §6, all informational or
low severity and non-blocking; they are recorded for P5-E rather than treated as P5-B failures.

**Gate G5 is NOT declared by this report.** Only the final Phase 5 / P5-E independent audit may declare
G5 on a frozen candidate. The record and cycle log correctly leave G5 pending.

---

## 1. Identity, diff confinement and invariants

Independently derived from git and the working tree before and after every run:

| Item | Independently verified value |
| --- | --- |
| HEAD | `39610ad79a7ca1d690b6b715d30d2a9f42ed5580` |
| Branch / origin | `wp/phase1` / `origin/wp/phase1` = `07630d4` |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `5ad13720832330c68b487f99c0192e77b4364bdf` |
| App SHA-256 (CRLF working tree) | `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` |
| App bytes / CRLF pairs / lines | **254,087 / 6,304 / 6,305** |
| `git diff 4a9f9e0..HEAD -- scripts/notebook-studio.html` | **empty** (exit 0) |
| P5-A control file (`%TEMP%\opencode\notebook-studio-p5a-final.html`) | 254,087 bytes / 6,304 CRLF / 6,305 lines; SHA-256 `AE964E5C...` |
| Plan git blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |
| Rollback baseline blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` (unchanged) |
| Large-plot fixture | PNG **1600 × 900**, **27,411 bytes**, signature `89504E470D0A1A0A`, blob `2d60edae...` |
| Node / Playwright | v24.20.0 / 1.65.1 |

**Diff confinement.** `git diff --name-status 4a9f9e0..HEAD` contains only the P5-B test spec, the
test-only PNG fixture, the Phase 5 record §2 append, the cycle-log entries and the QA report. The app
blob is identical at every commit from `4a9f9e0` to HEAD; `git diff 4fecf2f..HEAD -- scripts/` is
empty. No plan, rollback-fixture, Phase 4 record/protocol, trust-model or prior QA/audit file changed.

**Storage/schema/Bus/output-persistence/single-file invariants.** Because the shipped file is
byte-identical to the P5-A final build, P5-B introduces no change to storage keys, `SCHEMA_VERSION` /
`schemaVersion`, the Studio Bus v2 contract, output persistence, the run-generation guard, the Pyodide
queue, run-all, teardown, SQL scope, the Phase 4 formats or the single-file/dependency model. The
Phase 4 static guards S5-28/S5-29/S5-30 pass **6/6**, and the full matrix re-runs the Phase 1–4
persistence, Bus, export and containment rows. The source still contains exactly `np_notebook_state`,
`np_notebook_state_recovery`, `np_theme`, `SCHEMA_VERSION = 1` and `MAX_SUPPORTED_SCHEMA_VERSION = 1`;
no new `<script src>`, package, build step or second HTML file is added.

**Spec hygiene.** The new spec contains no `.skip`, `.only`, `test.fixme`, `waitForTimeout(` or fixed
sleep; its only timeout is the operational `test.setTimeout(120000)`. All doubles
(`window.__plotDouble`, `window.__install`, `window.__mdPwned`) are test-side API-boundary doubles, not
app hooks. The shared helper's pre-existing fixed delays are not on the P5-B path.

---

## 2. Independently reproduced evidence

All suites ran sequentially; no other suite or mutant run overlapped the full matrix. The full matrix
used `--workers=2`, stability used `--repeat-each=5 --workers=4`, and the batch spec used its default
workers.

| Command | Independently observed result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 207,019 chars** |
| `npx playwright test tests/phase5-b-ui-states.spec.js --reporter=list` | **28/28 passed** (17.5 s), 7 rows × 2 origins × 2 browsers |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (582 ms) |
| P5-B against the hash-verified P5-A final via `NB_APP_PATH` | **28/28 passed** (15.4 s); override log active |
| `npx playwright test tests/phase5-b-ui-states.spec.js --repeat-each=5 --workers=4` | **140/140 passed** (1.2 min) |
| `npx playwright test --workers=2 --reporter=list` | **730/730 passed** (13.1 min), clean first pass |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (5.6 s) |
| `npx playwright test --list` | **730 tests in 20 files** |
| `node --check tests/phase5-b-ui-states.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| `git diff 4a9f9e0..HEAD -- scripts/notebook-studio.html` | **empty** (exit 0) |

**Environment honesty.** My full-matrix run was a clean first pass: **no** 60 s CodeMirror boot
timeouts and **no** `fonts.gstatic.com` CORS console errors. The record's earlier noisy
`--workers=3` attempts (727/730, three Firefox boot timeouts, no assertion executed) and the QA
addenda's noisy attempts are consistent with the documented environmental flake class; none was counted
as a pass here, and none was needed. Every count above came from executed assertions.

**Control assessment.** The P5-A final file was hash-verified before use (SHA-256, bytes, CRLF, lines
all match §1). P5-B changes no shipped behavior, so the control passing 28/28 is the expected
**test-only lock**, not a behaviour-change discriminator; the record and cycle log say exactly that.
Sensitivity is established independently by the mutants in §3, not by the control.

---

## 3. Test-strength review and independent mutants

I read all seven rows against handoff §6 and reproduced the four formerly-open mutant classes that QA
had used, on fresh temporary copies under
`%TEMP%\opencode\p5b-audit-mutants\`. Each mutant was run through `NB_APP_PATH` on Chromium for
`file://` and loopback HTTP (2 tests per row). No tracked app/test file was edited; the app copy
baseline was first proved byte-identical to `scripts/notebook-studio.html`.

| Temp mutation | Targeted row | Observed | Interpretation |
| --- | --- | --- | --- |
| Remove `if (mySeq !== inspectorSeq) return;` | S6-10 | **2 failed** | newest-wins / MutationObserver assertion is genuine |
| Remove `height > 20000` from the resize guard | S6-12 | **2 failed** at 20,100 px | the 20,100 boundary is outside the 3 px deadband and discriminating |
| Change CSS iframe `sandbox = ''` to `'allow-scripts'` | S6-13 | **2 failed** | the allow-less sandbox assertion is genuine |
| Emit a success toast before `getPyodide()` inside the installer | S6-11 | **2 failed** | the held-runtime no-false-success assertion is genuine |

These are the exact classes that survived before remediation; all four now fail, so the remediations
are real rather than cosmetic. Together with the assertions actually read in the spec, they show the
matrix is non-vacuous at the points the QA findings touched.

**Row-by-row inspection of the requested areas.**

- **S6-08 (theme).** Toggles dark → light → reload → dark; asserts `data-theme`, `np_theme`, body,
  editor and status-text colour change, editor content and `.workspace` scroll survive, a tab remains
  focused, and the reload keeps choice plus edit. Honest and strong on persistence. It does not read an
  output-region colour (see AUD-P5B-01), and the focus check follows a programmatic click, which is a
  deliberate way to avoid the click moving focus. The record states the tested scope accurately.
- **S6-09 (Markdown/sanitizer).** Real render/edit/re-render; heading, task text, code fence, Mermaid
  fence and image asserted; `input` count 0 (the fail-closed `FORBID_TAGS` includes `input`, so the
  task-list checkbox is intentionally stripped and only the text remains); `onerror` removed; zero
  scripts; `window.__mdPwned` undefined; `.mermaid`/`.katex` absent; render survives a theme change.
  This matches the shipped sanitizer and the record's task-list wording.
- **S6-10 (inspector).** Empty state, then populated `alpha`/`beta` rows with type/preview; overlapping
  slow (300 ms) then fast snapshots observed through a `MutationObserver` so the discarded slow render
  cannot pass unseen; close restores focus to the toggle. The `mySeq` mutant is caught.
- **S6-11 (installer).** Empty input makes no runtime call; the runtime load itself is held and no
  success may appear before it resolves; a held micropip install shows `Installing`/disabled and no
  success before resolution; success appears only after resolution; rejection yields the failure toast,
  exactly one new logged error and no success text; Enter uses the same path; the input stays focusable.
  The pre-runtime-success and double-error mutants are caught. The installer is a clearly labelled
  micropip/Pyodide double; no real package resolution is claimed.
- **S6-12 (preview sizing).** A real 900 px HTML block grows the real sandboxed iframe; wrong-source,
  25,000 px, string and `NaN` messages are ignored; the 20,000 px height is accepted and 20,100 px is
  rejected through the real `ResizeObserver`; the companion CSS preview is fixed at 180 px and
  scriptless; host page/workspace scroll metrics stay usable. The wording is accurate in the record
  ("ignored, height unchanged"), though the spec's block comment still says "clamped away (ignored)"
  (AUD-P5B-03). The large plot is exercised in the output region (S6-14), not inside the preview
  iframe (AUD-P5B-02).
- **S6-13 (containment).** Hostile CSS/HTML cannot change the host background, hide the Save button or
  insert the marker; the HTML frame never gets `allow-same-origin`; the real CSS frame applies the
  hostile background only inside itself, has zero scripts and an allow-less sandbox; both themes keep
  the host usable; 360 and 768 have no page overflow; the static export has no `<script` and carries
  the HTML-omission note. The CSS sandbox check is allow-less rather than strict `=== ''`
  (AUD-P5B-04).
- **S6-14 (long output / large plot).** 300 stdout lines scroll inside `.cell-output` (`max-height:
  480px`); a real 1600 × 900 fixture PNG loads (`naturalWidth === 1600`) and its rendered/scroll width
  stays inside the output; no page overflow at default or 360 px; export contains the fixture's base64
  prefix and no `<script`. The large plot is a labelled Pyodide double; that is stated in the record.
  No plot-only export note is asserted (AUD-P5B-05).

**No weakened/skipped/fixed-sleep assertions were found.** The app is unchanged, so no row can pass by
changing application behaviour; the four formerly-surviving mutants are now caught.

---

## 4. Findings

### AUD-P5B-01 — S6-08 does not assert output-region colour (Low, coverage)

Handoff §6 S6-08 asks that "editor/status/output colors update". The row measures `body`, `.CodeMirror`
and `#saveStatusText` colours but not the `.cell-output`/output text colour. Record §2.3/§2.4 honestly
narrow the claim to body/editor/status, and the output region inherits the same `data-theme` tokens, with
S6-06 already pinning output-error contrast in both themes. **Impact:** a theme regression isolated to
the output region would not be caught by this row; no current defect is shown. **Action:** add an
`.cell-output` colour assertion in P5-E or record the narrowed scope explicitly.

### AUD-P5B-02 — S6-12 does not place the large plot inside the preview iframe (Low, coverage)

Handoff §6 S6-12 says the preview "resizes with long content and a large plot". The row grows the HTML
preview with a 900 px block and verifies a fixed-height CSS preview, but the 1600 × 900 plot is exercised
only in the output region (S6-14). The resize path is content-agnostic (`ResizeObserver` on
`#__nb_content__`), and S6-14 covers large-plot containment, so no behaviour is unverified overall.
**Impact:** a preview-specific large-image sizing regression would not be caught by S6-12. **Action:**
optional large-image-in-preview case in P5-E, or accept the narrower scope.

### AUD-P5B-03 — Loose "clamp" wording in the spec comment and coder commit (Informational, wording)

The app rejects finite heights above 20,000 and leaves the displayed height unchanged; it does not
clamp content to 20,000. Record §2.3/§2.4 correctly say "ignores (leaves the height unchanged)". The
spec's block comment still says "clamped away (ignored)", and the coder commit `4fecf2f` message says
"25,000 px clamp". The authoritative evidence is accurate; only the loose comment/commit wording
remains. **Impact:** none on correctness. **Action:** align the comment/commit wording when convenient.

### AUD-P5B-04 — CSS sandbox assertion is allow-less, not strict empty (Informational, assertion depth)

S6-13 asserts the CSS iframe's `sandbox` is non-null and contains no `allow-*`; the shipped value is
`sandbox=""` and an `allow-scripts` mutant is caught, so the security property (no sandbox capability)
is tested. Record §2.7 says "empty (no `allow-*`) sandbox", which is accurate for the shipped value but
broader than the test condition (an unknown non-allow token would pass). **Impact:** none for the
no-capability property. **Action:** assert `sandbox === ''` or say "allow-less" if exact emptiness is
wanted.

### AUD-P5B-05 — S6-14 does not assert an export note for a plot-only export (Informational, coverage)

S6-14 pins the fixture base64 prefix and the absence of `<script`, and repeats containment at 360 px,
but does not assert an export note (or its intentional absence) for the plot-only export. S6-13 covers
the HTML-preview-omission note. **Impact:** the "export notes remain honest" clause is only indirectly
covered. **Action:** optional note assertion in P5-E.

No blocking finding was found. The shipped app is unchanged, all required commands are green, the
control is a valid test-only lock, and every formerly-surviving mutant class is now caught.

---

## 5. QA closure and carried limitations

The QA report's final addendum (commit `39610ad`) closes QA-P5B-01..06 with PASS. My independent checks
agree with the substantive closures: S6-10 newest-wins/close-focus, S6-11 pre-runtime/pre-install
no-false-success and exactly-one-error, S6-12 20,000/20,100 boundary, S6-13 CSS path and 768 px, S6-08
status colour, and S6-14 fixture-prefix/360 px are all present and pass, and the corresponding mutants
fail. The QA report's own S6-13 "empty vs allow-less" wording note is carried as AUD-P5B-04. QA-P5B-05
narrowed the record rather than adding an output-colour assertion; I record the remaining output-colour
gap as AUD-P5B-01.

Limitations carried into this decision (none is a P5-B failure):

- **Labeled doubles, not real runtimes.** The large plot is a real 1600 × 900 PNG delivered through a
  Pyodide double; the installer is a labeled micropip/Pyodide double. No real matplotlib/micropip
  download or OS package resolution is exercised.
- **Environment matrix.** Chromium and Firefox on `file://` and loopback HTTP only. WebKit, real OS
  pickers/permissions, true CDN-denied operation and arbitrary real user-content rendering remain
  outside the matrix.
- **DOM-level containment.** Sandbox/attribute/behaviour checks are meaningful but are not browser-
  engine fuzzing; the CSS path is asserted through the real iframe document, not visual pixel capture.
- **P5-B is test-only.** No application behavior is changed or newly guaranteed by this batch; the
  rows lock existing P5-A behavior. The prior-batch control is a compatibility lock, not a
  behaviour-change discriminator.
- **Coverage residuals.** AUD-P5B-01/02/05 are narrow handoff-coverage gaps; AUD-P5B-03/04 are wording
  and assertion-depth notes. Behaviours are partly covered by S6-06, S6-13, S6-14 and the Phase 1–4
  suites, and no current application defect is demonstrated.

---

## 6. Decision

**P5-B: APPROVE WITH FINDINGS.**

The batch is accepted as a correct, non-vacuous, test-only UI-state matrix. The final spec passes
28/28 on both browsers and both origins, the prior-batch control passes 28/28 as an expected test-only
lock, the Phase 4 static guards pass 6/6, stability passes 140/140, the full matrix passes 730/730 at
`--workers=2` on a clean first pass, rollback passes 2/2, `--list` is 730 tests in 20 files, inline
syntax is 207,019 chars, and the spec parse and diff checks are clean. The shipped app is byte-identical
to the P5-A final build. Independent mutants catch all four formerly-surviving classes.

The findings AUD-P5B-01..05 are non-blocking coverage/wording residuals for P5-E; none demonstrates an
application defect, a skipped/weakened test or a fixed sleep.

**Gate G5: NOT DECLARED.** This decision covers only P5-B. Gate G5 may be declared only by the final
Phase 5 / P5-E independent audit on a frozen candidate, after the full documented control matrix and
the carried limitations are re-checked. Nothing here should be read as a G5 declaration or as a claim
about WebKit, real runtimes, CDN-denied operation or untested browsers.

---

## 7. Repository state and deliverable

- HEAD `39610ad...`; app blob `5ad13720832330c68b487f99c0192e77b4364bdf`; SHA-256 `AE964E5C...`;
  254,087 bytes / 6,304 CRLF / 6,305 lines; `git diff 4a9f9e0..HEAD -- scripts/notebook-studio.html`
  empty. Plan blob and rollback baseline blob unchanged. Working tree clean before and after the audit.
- All temporary control copies and mutants live under `%TEMP%\opencode\` and are outside the
  repository; no tracked app, test, fixture, record, plan or prior report was modified.
- The only change made by this review is this report, committed alone with the message
  `Audit (independent): Phase 5B decision`. Nothing was pushed, merged, reset, cleaned, stashed or
  switched.

**P5-B: APPROVE WITH FINDINGS. Gate G5 remains undeclared.**
