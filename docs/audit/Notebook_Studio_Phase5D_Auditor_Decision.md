# Notebook Studio — Phase 5 P5-D independent auditor decision

Auditor: independent (spawned reviewer; not the P5-D coder, the QA/QC reviewer or any prior-phase
auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`f2335904d4431b1cb2fde80f7ddb28e2b0a58f74` ("QA: Phase 5D final closure"), on top of `3546c4c`
(closure hardening), `05a78a0` (QA closure addendum), `51990eb` (QA remediation), `4c90db7` (QA
report), `a1a297e` (P5-D coder batch) and `847d743` (P5-C editorial). `origin/wp/phase1` is
`07630d4`; the branch is 31 commits ahead and nothing was pushed. The working tree was clean at the
start and end of the audit; the only repository change made by this review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §8 and Gate G5;
`docs/remediation/Notebook_Studio_Phase5_Handoff.md` §8, §9 and §13;
`docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` §4 (4.1…4.8);
`docs/audit/Notebook_Studio_Phase5D_QAQC.md` (the base report and both closure addenda);
`tests/phase5-d-inventory-permissions.spec.js`, `tests/helpers.js`;
`docs/security/Notebook_Studio_Trust_Model.md` §8; and
`docs/audit/Notebook_Studio_Phase5C_Auditor_Decision.md` for style/scope precedent. No plan, app,
test, workflow, record, trust-model or prior QA/audit file was modified.

**P5-D decision: APPROVE WITH FINDINGS.** The batch is test/documentation-only and the shipped app
is byte-identical to the P5-C final build. S6-18's denied-clipboard row is honest (payload, toast,
error-log row, no page error) and its permission guard is broad; S6-20 renders a Mermaid fence as
code with no Mermaid/MathJax DOM, globals, requests or errors; S6-17 covers the current visible
control set, the palette overlay/inner dialog/listbox and the drawer regions, and the §8.1 table
matches the source, including the corrected palette split. All required closure mutants fail 4/4.

The findings AUD-P5D-01…04 are coverage/documentation residuals, not a current application defect,
a storage/schema/Bus change, a false test pass or a false Gate G5 claim. AUD-P5D-01 and -02 are Low
coverage gaps in the “real Tab stop” and reverse-inventory claims; -03 and -04 are informational
documentation/guard-depth notes. They are recorded for P5-E or a follow-up.

**Gate G5 is NOT declared by this report.** Only the final Phase 5 / P5-E independent audit on a
frozen candidate may declare G5. The record and QA report correctly leave G5 pending.

---

## 1. Scope, submission and identity

**Scope reviewed:** S6-17 (control inventory), S6-18 (denied permissions/fallbacks and no new
permission) and S6-20 (Mermaid/MathJax decision), plus the P5-D test spec and the trust-model/
record/cycle-log documentation. This batch is test/docs-only; the shipped app must be unchanged.

| Item | Independently verified value |
| --- | --- |
| HEAD | `f2335904d4431b1cb2fde80f7ddb28e2b0a58f74` |
| Parent chain | `3546c4c14119383edef0bd705131bac0c3564da2` → `05a78a0d263053260f1112b76a9ed01eb102fddd` → `51990eb0dc249eeb93127d45e8d6fe5755fcde20` → `4c90db73746a5c8dc42ace32129a448420b65629` → `a1a297efa902743c760d40b469517bf484346fa2` → `847d743e4810db1c867ac56fbdd97c1adec34b81` |
| Branch / origin | `wp/phase1` / `origin/wp/phase1` = `07630d4d74e5d75fd0847c122e4bd7a5cc389f2c` (31 ahead) |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| App SHA-256 (CRLF working tree) | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| App bytes / CRLF pairs / logical lines | **256,613 / 6,373 / 6,374** |
| P5-D spec blob | `6d6e9b0f1c12b35acbb362ffc65b6596b070153c` |
| Trust-model blob | `918ea22449b71770ff0304984802d249e2bec761` |
| Record blob | `4a109c548b908dd8e2f4603a6160e8b38b1fcd07` |
| Plan blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |
| Node / Playwright | `v24.20.0` / `1.65.1` |

`git diff 847d743..HEAD -- scripts/notebook-studio.html` is **empty** (exit 0). The P5-D commit set
changes only the new spec, the trust-model §8, the implementation record §4 and the cycle log; the
QA commits change only the QA report. The app is byte-identical to the P5-C final build; no storage
key, `SCHEMA_VERSION`, Studio Bus constant, output-persistence rule, export/import path,
dependency, CDN or permission changed. The plan is unchanged and the app remains one self-contained
HTML file with no new runtime dependency.

**Invariants re-checked in the live source:** `STATE_KEY = 'np_notebook_state'`,
`SCHEMA_VERSION = 1`, `BUS_SCHEMA_VERSION = 2`; the same `np_*` and `gemini_studio_*` keys; outputs
are not persisted; the same CodeMirror/font/Pyodide/sql.js dependency set. These are inherited
unchanged from P5-C and are re-exercised by the full matrix.

---

## 2. Independently reproduced evidence

All suites were run sequentially; no other browser suite or mutant overlapped the full matrix. The
full matrix used `--workers=2`; stability used `--repeat-each=5 --workers=4`.

| Command | Independently observed result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 208,160 chars** (matches the record) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (13.9 s): S6-17/S6-18/S6-20 × 2 origins × 2 browsers |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (1.2 s) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (6.6 s) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --repeat-each=5 --workers=4` | **60/60 passed** (50.4 s) |
| `npx playwright test --workers=2 --reporter=line` | **750/750 passed** clean first pass (14.3 min), including rollback 2/2; no timeout or CDN/CORS failure counted |
| `npx playwright test --list` | **750 tests in 22 files** |
| `node --check tests/phase5-d-inventory-permissions.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity after all runs | **256,613 bytes / `7220600B…` / 6,373 CRLF / 6,374 lines**; blob `84342be…`; working tree clean |

**Environment honesty.** This host produced a clean full-matrix first pass: no 60 s CodeMirror boot
timeout and no `fonts.gstatic.com` CORS console noise. No result below is a timeout or a
CDN/CORS-noise result. The QA report's earlier 748/750 Firefox CORS attempt did not recur and is
not counted as a pass here.

**Control assessment.** The app is byte-identical to the P5-C final build, so a separate
prior-batch behavioral control would be the candidate itself. The coder/QA state this explicitly;
the non-vacuity evidence is the mutant set below, not a before/after behavior comparison. That is
honest and is the correct control for a test/docs-only batch.

**Spec hygiene.** The P5-D spec contains no `.skip`, `.only`, `fixme` or fixed sleep; its only
timeout is the operational `test.setTimeout(120000)`. All doubles (denied
`navigator.clipboard`) are test-side API-boundary doubles, not app hooks.

---

## 3. Row-by-row review

### S6-17 — control inventory

**Exercised.** On both origins and browsers the spec opens a two-notebook workspace with a throwing
JavaScript cell (to create error-log row controls) and a Markdown cell. It checks the 15
toolbar/installer/status selectors plus all 8 quick-add buttons for presence, non-empty derived
name, non-empty role, programmatic focus and `tabIndex >= 0`; separately asserts the installer
input's explicit `aria-label`; checks `#tabsList` is a tablist and the tabs/closes carry role/name/
roving tabindex; checks run/lang controls for name/role/`tabIndex >= 0`; checks cell-action labels
are non-empty and unique; checks the four export menu items after opening the menu; opens the
inspector and error drawers and checks their region roles/labels and button names; checks the
dynamically created error-row copy/dismiss buttons; opens the palette and checks the overlay
`role=presentation`, the inner `.cmd-palette` `role=dialog`/`aria-modal`/`aria-labelledby`, the
label text, the listbox role/label, the combobox focus/name and the option/`aria-activedescendant`/
`aria-selected` state; checks the four status live regions; rejects positive tabindex anywhere;
checks the hidden file input type/name; and checks the source's static ids (four tags) plus exact
`role="button"` ids are documented. The trust table contains every `INVENTORY` marker.

**Sound.** The runtime checks are real DOM assertions on the app-rendered controls. The palette
overlay/inner dialog/listbox split is now correct (the overlay is `role=presentation`; the inner
`.cmd-palette` is the labelled `aria-modal` dialog), and the §8.1 table matches the source. The
drawer regions, the installer `aria-label`, the file input and the static `role=button` control are
asserted. The current visible control set is covered, and the required static-control and
role=button mutants are caught.

**Gaps.** The “real Tab stop” proof is applied to the static set and run/lang controls but not to
the dynamically created cell-action, export-menu, drawer and error-row buttons: those are checked
for label/role/focus or text, not `tabIndex >= 0`. A `tabindex="-1"` on an export item or a cell
copy action passes **12/12** (AUD-P5D-01). The reverse inventory extracts only
`button/input/select/textarea` plus exact double-quoted `role="button"` tags; a static
`<div role="menuitem" id="menuUndocumented">` passes **12/12** (AUD-P5D-02). The trust model lists
`#tabsList`'s name source as `aria-label`, but S6-17 checks only its role, so removing that label
passes **12/12**; `#statusErrorText` (a `role=status`/`aria-live` region) is not in §8.1 or S6-17
(AUD-P5D-03). The name helper is a simplified DOM derivation (aria-labelledby → aria-label →
placeholder → textContent), not the full ARIA name algorithm; the installer exception is now
closed and the current controls pass.

**§8.1 table.** The palette row now separates `#commandPaletteModal` (presentation overlay) from
`.cmd-palette` (dialog, `aria-modal`, `aria-labelledby="cmdPaletteLabel"`), and the listbox/input
rows are correct. `#fileInput` is documented as a hidden file control and asserted for type/name,
not visibility/focus. Status/live rows are announcement-only. The table matches the current source;
the status/live completeness caveat is AUD-P5D-03.

### S6-18 — denied permissions and fallbacks

**Exercised.** A labeled `navigator.clipboard` double records the `writeText` argument and rejects.
The test clicks a real per-cell Copy action, waits for `Copy failed`, asserts exactly one write, the
payload equals the first cell's source, `errorCount > 0`, no `pageerror`, and a `Copy failed` row in
the error log. The source guard rejects a broad permission list: notifications (dotted/constructor
and window forms), Permissions API, `requestPermission(`, geolocation, media devices,
`getUserMedia`, `getDisplayMedia`, share, persistent/estimated storage, USB/serial/Bluetooth/HID/
wake lock/credentials, directory picker, clipboard read, plus bracket
`navigator['share'|…]`. It requires the only dotted `navigator.*` surface to be `clipboard`. The
§8.2 storage row cites only Phase 1 N1-10 (quota) and FAIL-9 (recovery-key write denied), removing
the unrelated Studio Bus rows.

**Sound.** The runtime denial path is honest and the payload/log assertions are real. The source
contains no forbidden permission API and only `navigator.clipboard.writeText`; the positive
allowlist is satisfied. The storage citation is now accurate. No new permission is requested.

**Gaps.** The bracket/window denylist is not exhaustive: a function containing
`window['Notification']('x')` and `const k='share'; navigator[k]({})` passes **12/12** because the
guard matches `window.Notification`/`new window.Notification` and literal bracket keys, not
`window[...]` or computed keys (AUD-P5D-04). The QA addendum discloses computed/variable-key
residuals; `window['Notification']` is an additional shape. The current app is clean, so this is a
future-regression gap. The §8.2 “Not requested” row lists a subset of the guard's denied surfaces;
the guard is broader, so the doc is conservative rather than false.

### S6-20 — Mermaid/MathJax decision

**Exercised.** A Markdown cell with a ```mermaid fence is rendered by the real Markdown pipeline.
The test asserts the heading, the fence content inside `pre code`, no `.mermaid`/`.katex`/
`.mjx-container` inside the rendered view, `window.mermaid`/`window.MathJax`/`window.katex` all
`undefined`, no request URL matching Mermaid/MathJax/Katex, no matching console error,
`errorCount === 0`, and no `mermaid|mathjax|katex` string in the app source. It checks the trust
§8.3 decision markers and the record section markers.

**Sound.** The fence is ordinary code and the app loads no Mermaid/MathJax dependency, script,
global or stylesheet. The decision text is non-overclaiming: not implemented, not part of this
remediation, separate approval required for parity. The `.mjx-container` mutant fails 4/4. An
app-source `.MathJax` class is also caught by the source regex. User-supplied Markdown classes are
outside the library-feature claim and are not a Mermaid/MathJax integration.

**Gaps.** The DOM negative is limited to the named classes; a user-content `.MathJax` span would not
be caught, but it is not a loaded library and the source/global/request guards cover an app-added
integration. The request filter is name-based; a differently named MathJax asset is outside this
static check, though the app-source regex would catch a literal reference. These are residual
depth notes, not current defects.

---

## 4. Independent mutants and probes

All mutants were applied to copies under `%TEMP%\opencode\`; no tracked file was edited. App mutants
used `NB_APP_PATH`. Every run used the current P5-D spec on both browsers and both origins. A
“survivor” means the targeted row still passed.

| # | Temporary mutation | Target | Observed |
| --- | --- | --- | --- |
| a | Remove the `#pkgInstallInput` `aria-label` (placeholder remains) | S6-17 | **4 failed / 8 passed** at the explicit `aria-label` assertion (line 179) |
| b | Add `<div role="button" tabindex="0" id="btnUndocumented2">` | S6-17 | **4 failed / 8 passed** at the role=button documented-id check (line 332) |
| c | Add `navigator['share'](…)` and `new window.Notification(…)` in a function | S6-18 | **4 failed / 8 passed** at the forbidden-pattern guard |
| d | Add a `.mjx-container` span after the Markdown `innerHTML` | S6-20 | **4 failed / 8 passed** at the `.mjx-container` count (line 443) |
| e | `tabindex="-1"` on an export menu item | S6-17 | **12/12 passed** — survivor, AUD-P5D-01 |
| f | `tabindex="-1"` on a cell copy action | S6-17 | **12/12 passed** — survivor, AUD-P5D-01 |
| g | Add a static `<div role="menuitem" tabindex="0" id="menuUndocumented">` | S6-17 | **12/12 passed** — survivor, AUD-P5D-02 |
| h | Remove `#tabsList` `aria-label="Notebooks"` | S6-17 | **12/12 passed** — survivor, AUD-P5D-03 |
| i | Add `window['Notification']('x')` and computed `navigator[k]({})` | S6-18 | **12/12 passed** — survivor, AUD-P5D-04 |

The four required closure mutants fail 4/4 at the intended assertions; the QA closures are
non-vacuous. The survivors are not counted as passes of their row claims; they map to the findings
below. All temp files were removed; the app blob/SHA and working tree were re-verified clean.

---

## 5. Findings

### AUD-P5D-01 — S6-17’s “real Tab stop” proof is partial for dynamically created controls (Low, coverage; actionability: High)

**Evidence.** The static set and `.cell-run-btn`/`.cell-lang-select` require `tabIndex >= 0`, but
the export menu items, cell-action buttons, drawer buttons and error-row buttons are checked for
role/text/name/focus or label, not for a non-negative tab index. A `tabindex="-1"` on an export
item or a cell copy action passed **12/12**. Inactive tabs use `tabindex="-1"` by design, and
palette listbox options are not Tab stops; the §8.1 sentence “every interactive control below has
… a non-negative tab index (a real Tab stop)” and record §4.3's broad wording are therefore wider
than the test and the roving-tab/listbox model.

**Impact.** A regression that removes a dynamic button from the Tab order can pass S6-17 while the
control remains programmatically focusable. The current app is correct; no current accessibility
defect is claimed.

**Recommendation.** Assert `tabIndex >= 0` for every documented non-roving button/menu item (cell
actions, export items, drawer buttons, error-row buttons) and explicitly exempt the active/inactive
roving tab and the `aria-activedescendant` options. Narrow the §8.1/record wording to the actual
model.

### AUD-P5D-02 — The reverse inventory covers only four tags plus exact `role="button"` (Low, coverage; actionability: Medium)

**Evidence.** S6-17 extracts static `button/input/select/textarea` ids and exact double-quoted
`role="button"` tags. A static `<div role="menuitem" tabindex="0" id="menuUndocumented">` passed
**12/12**; an `<a id=…>` or other static control with a role is likewise outside the extractor.
The record claims the source's static control ids are a subset of the documented inventory; that is
true for the extracted four-tag/role=button scope, not for all static controls.

**Impact.** A new undocumented static menu item or anchor control can ship without failing the
reverse-inventory assertion. The current app has no undocumented control; this is a future-
regression/guard-depth gap.

**Recommendation.** Extract every static element with an id and an interactive tag/role (including
`role="menuitem"`, links and custom role controls), or derive the documented id set from §8.1 and
compare both directions. Keep the four-tag/role=button checks as secondary checks.

### AUD-P5D-03 — Two documented inventory items are not asserted (Informational, documentation/coverage; actionability: Medium)

**Evidence.** §8.1 lists `#tabsList` with name source `aria-label`, but S6-17 checks only
`role=tablist`; removing `aria-label="Notebooks"` passed **12/12**. §8.1 says “Status/live elements
are listed for completeness”, but `#statusErrorText` (`role=status`/`aria-live="polite"`, the
error-count live region) is absent from the §8.1 table and S6-17 checks only four other statuses.
P5-A S6-05 checks `#statusErrorText` and P5-A S6-01 covers the tab/tablist names, and the current
app is correct, so this is not a P5-D behavior defect.

**Impact.** A name regression on the tablist or a live-region regression on the error count would
not be caught by S6-17, although the P5-A suite would catch the latter.

**Recommendation.** Add the `#tabsList` name assertion and a `#statusErrorText` row/status check,
or narrow the “status/live elements are listed for completeness” wording to the four listed
regions.

### AUD-P5D-04 — The permission guard misses `window[...]` and computed `navigator` keys (Informational, guard depth; actionability: Low)

**Evidence.** A function containing `window['Notification']('x')` and
`const k='share'; navigator[k]({})` passed **12/12**. The guard matches `new Notification`,
`window.Notification` (dotted), literal bracket `navigator['share'|…]` and the dotted
`navigator.<letters>` allowlist; it does not match `window[...]`, `globalThis`, optional chaining or
computed keys. The QA addendum already discloses computed/variable-key and exact-quoting residuals;
`window['Notification']` is an additional shape. The current source has no such call and the only
dotted `navigator` surface is `clipboard`.

**Impact.** A future permission-gated API could be added through a window/bracket/computed access
without failing S6-18. No current behavior or permission is affected.

**Recommendation.** Use a small permission-surface allowlist (clipboard writeText, file pickers,
downloads, localStorage) and inspect window/global/bracket/computed accesses, or document this
residual explicitly in §8.2/A.4. Keep the dotted/bracket mutants.

---

## 6. QA-P5D-01…07 status and fixed/deferred/blocked/not-run

| QA finding | Status in this audit | Independent check |
| --- | --- | --- |
| QA-P5D-01 palette row wrong | **CLOSED** | §8.1 separates the presentation overlay from `.cmd-palette` dialog; S6-17 asserts role/aria-modal/aria-labelledby; overlay/dialog mutants fail 4/4 |
| QA-P5D-02 one-directional inventory | **CLOSED for the specified button/div role=button scope; residual AUD-P5D-02** | Added static button fails 4/4; static role=menuitem still passes 12/12 |
| QA-P5D-03 names/roles/real Tab stops | **CLOSED for installer/run/lang/file/hidden-input/static Tab stops; residuals AUD-P5D-01/03** | Installer `aria-label` removal fails 4/4; run/lang and static tabIndex checks; export/cell-action `tabindex=-1` still passes 12/12; tablist name removal passes 12/12 |
| QA-P5D-04 storage citation | **CLOSED** | §8.2 cites only Phase 1 N1-10/FAIL-9; no Studio Bus rows |
| QA-P5D-05 substring permission guard | **CLOSED for specified dotted/new/literal-bracket mutants; residual AUD-P5D-04** | `new Notification`, `navigator.share`, `navigator['share']`/`new window.Notification` fail 4/4; `window['Notification']`/computed key passes 12/12 |
| QA-P5D-06 payload/log row | **CLOSED** | Payload equals cell source; toast/error-log row asserted; wrong-payload and wrong-log mutants fail 4/4 |
| QA-P5D-07 Mermaid DOM/globals | **CLOSED** | `.mjx-container`/globals/requests checked; `.mjx-container` mutant fails 4/4 |

**Fixed.** The P5-D spec, trust §8 and record §4 implement the inventory, denial and Mermaid
decision rows; the required QA closure mutants are caught 4/4; the app is unchanged. The QA final's
“all findings closed” is accurate for the named QA-P5D findings and the specified closure mutants,
and the A.4 residual limits are documented. It should not be read as a universal source-control or
Tab-stop guarantee: the new AUD-P5D findings above record the remaining guard-depth gaps. They are
not false closures or current app defects.

**Deferred.** AUD-P5D-01…04 are recorded for P5-E or a follow-up. No current app issue is deferred.

**Blocked.** Live GitHub Actions execution is environment-blocked (no runner/`gh`, nothing pushed);
real OS permission prompts, true CDN/network denial and WebKit remain outside the matrix.

**Not run.** No live GitHub Actions run, artifact upload, branch-protection result, real
assistive-technology/screen-reader audit, real OS picker/clipboard prompt, WebKit run, or real
Pyodide/matplotlib/sql.js runtime was possible/attempted. None is counted as a pass.

---

## 7. Gate G5 status

**Gate G5: NOT DECLARED.** This decision covers only P5-D. P5-E (static guards, docs/identity,
final package) remains; only the final Phase 5 / P5-E independent audit on a frozen candidate may
declare G5. The record and QA report correctly leave G5 pending, and nothing in this document is a
G5 declaration.

---

## 8. Carried limitations and non-guarantees

- The inventory is a DOM/Playwright subset, not a full accessibility-tree or real
  assistive-technology audit; names/roles use a simplified derivation, not the full ARIA
  accessible-name algorithm. The status/live elements are announcement-only, not focus targets.
- The denied clipboard is a labeled API-boundary double; storage/picker denial is inherited from
  Phase 1/4 tests. Real OS/browser permission prompts, real picker denial and real network denial
  remain outside the matrix.
- Mermaid/MathJax are not implemented and not claimed; parity is a separate, separately approved
  feature with a pinned dependency and its own trust analysis.
- Chromium + Firefox on `file://` and loopback HTTP; WebKit, real Pyodide/matplotlib/sql.js, real
  OS pickers and real screen-reader behavior remain outside. Live CI is environment-blocked.
- AUD-P5D-01…04 residual depth: dynamic Tab-stop proof, reverse-inventory tag scope, tablist name/
  status-live completeness, and permission guard window/computed-key scope.
- No output persistence, storage-key/schema change, Studio Bus change, new runtime dependency or
  second HTML file; the app is byte-identical to P5-C and the full matrix re-exercises the P1–P4
  invariants.

The approval is for the tested P5-D scope, not for the untested browsers, real permission prompts,
live CI or the full Gate G5 package.

---

## 9. Repository state and deliverable

- HEAD `f233590…`; app blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`; SHA-256
  `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
  6,374 lines. `git diff 847d743..HEAD -- scripts/notebook-studio.html` is empty. Plan blob
  `9941b6ba…` unchanged. Working tree clean before and after this review.
- The only repository change made by this review is this report, committed alone with the message
  `Audit (independent): Phase 5D decision`.
- No app, test, workflow, plan, handoff, record, trust-model, cycle-log, fixture or prior QA/audit
  file was modified; nothing was pushed, merged, reset, cleaned, stashed or switched. All temporary
  mutants and logs were removed.

**P5-D: APPROVE WITH FINDINGS. Gate G5: NOT DECLARED.**

---

## Amendment A (2026-12-05) — AUD-P5D-01…04 closure on `46a8310`

**Reviewed remediation:** HEAD `8a474f091a438a3f7d13c77fbf898fc20c388372` ("QA: Phase 5D final
residuals closed"), parent `46a8310` (P5-D QA closure), with `4fc37fb` (QA auditor-remediation
addendum) and `c1c276e` (P5-D auditor remediation) after this decision `639cc06`; the earlier
`51990eb`/`05a78a0` chain was already reviewed in the original decision on `f233590`. The
post-decision coder commits change only the P5-D spec, implementation-record §4.3/§4.4/§4.9/§4.10,
the trust model §8.1 and the cycle log; the QA commits add only their addenda. The app is unchanged: blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes / 6,373 CRLF /
6,374 lines. `git diff 847d743..HEAD -- scripts/notebook-studio.html` is empty (exit 0).

**Amended decision: APPROVE / PASS (amended; AUD-P5D-01…04 CLOSED; documented residuals carried).**
Gate G5 remains **NOT DECLARED**; only the final Phase 5 / P5-E independent audit may declare it.

### A1. Independently reproduced evidence

| Check | Independently observed result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 208,160 chars** |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (13.3 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (832 ms) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (5.7 s) |
| Stability `--repeat-each=5 --workers=4` | **60/60 passed** (45.9 s) |
| Full matrix `--workers=2` | **750/750 passed** clean first pass (14.9 min), including rollback 2/2; no timeout or CDN/CORS failure counted |
| `npx playwright test --list` | **750 tests in 22 files** |
| `node --check tests/phase5-d-inventory-permissions.spec.js` / `git diff --check` | **OK / clean** (exit 0) |
| App identity after all runs | **256,613 bytes / `7220600B…` / 6,373 CRLF / 6,374 lines**; blob `84342be…`; working tree clean |

The app is byte-unchanged from the audited P5-D build; only tests and documentation moved. The
clean full-matrix first pass had no CodeMirror boot timeout and no `fonts.gstatic.com` CORS noise;
no environment result was counted as a pass.

### A2. Finding closure

| Finding | Status | Independent closure evidence |
| --- | --- | --- |
| **AUD-P5D-01** dynamic Tab stops | **CLOSED** | S6-17 now asserts `tabIndex >= 0` on tab-close buttons, cell actions, export menu items, drawer buttons and error-row buttons. An export item `tabindex="-1"` failed **4/4** at line 246; a tab-close `tabindex="-1"` failed **4/4** at line 207; a cell-copy `tabindex="-1"` failed **4/4** at line 234. The trust/record wording scopes the claim to controls in the Tab order and names roving tabs/listbox options as exceptions. |
| **AUD-P5D-02** reverse inventory scope | **CLOSED** | S6-17 derives explicit roles plus implicit interactive-tag roles (`a[href]` → link, `summary` → button, form controls) and checks every static interactive-role id against the documented set. An added `<a id="linkUndocumented" href="#">` failed **4/4** at line 377; an added `<div role="menuitem" id="menuUndocumented">` failed **4/4** at the same check. |
| **AUD-P5D-03** unasserted inventory items | **CLOSED** | S6-17 asserts `#tabsList` `aria-label="Notebooks"` and `#statusErrorText` `role=status`/`aria-live="polite"`; both are in trust §8.1 and the inventory. Removing the tablist label failed **4/4** at line 186; removing the live-region attributes also failed **4/4**. |
| **AUD-P5D-04** window/bracket/optional access | **CLOSED** | S6-18 rejects any bracket `window[...]`/`navigator[...]`/`globalThis[...]` and optional-chaining `window?.`/`navigator?.`/`globalThis?.`. Harmless `void window['Notification']; void navigator['share'];` failed **4/4**; harmless `void navigator?.share;` failed **4/4** at line 444; computed `var k='Notification'; void window[k];` failed **4/4** at the same check. No mutant called the API or produced a boot crash/timeout; the failures were static assertions after page load. |

The four requested closures are non-vacuous and the app is unchanged. No open auditor finding
remains; the residuals in A4 are documented limitations, not current P5-D defects.

### A3. Independent mutants and probes

All mutants were applied to copies under `%TEMP%\opencode\`; no tracked file was edited. App mutants
used `NB_APP_PATH`. Every run used the current P5-D spec on both browsers and both origins.

| # | Temporary mutation | Target | Observed |
| --- | --- | --- | --- |
| a | `#exportHtml` `tabindex="0"` → `"-1"` | S6-17 / AUD-P5D-01 | **4 failed / 8 passed** at `tabIndex >= 0` (line 246) |
| b | Generated `.tab-close` `tabindex="-1"` | S6-17 / AUD-P5D-01 | **4 failed / 8 passed** at `tabIndex >= 0` (line 207) |
| c | Cell copy action `tabindex="-1"` | S6-17 / AUD-P5D-01 | **4 failed / 8 passed** at `tabIndex >= 0` (line 234) |
| d | Added static `<a id="linkUndocumented" href="#">` | S6-17 / AUD-P5D-02 | **4 failed / 8 passed** at the documented-id check (line 377) |
| e | Added static `<div role="menuitem" id="menuUndocumented">` | S6-17 / AUD-P5D-02 | **4 failed / 8 passed** at the documented-id check (line 377) |
| f | Removed `#tabsList` `aria-label="Notebooks"` | S6-17 / AUD-P5D-03 | **4 failed / 8 passed** at line 186 |
| g | Removed `#statusErrorText` `role`/`aria-live` | S6-17 / AUD-P5D-03 | **4 failed / 8 passed** at the live-region assertion |
| h | Harmless `void window['Notification']; void navigator['share'];` | S6-18 / AUD-P5D-04 | **4 failed / 8 passed** at the bracket guard; no call, no boot crash/timeout |
| i | Harmless `void navigator?.share;` | S6-18 / AUD-P5D-04 | **4 failed / 8 passed** at line 444; no call, no boot crash/timeout |
| j | Computed `var k='Notification'; void window[k];` | S6-18 / AUD-P5D-04 | **4 failed / 8 passed** at line 444; no call, no boot crash/timeout |

All requested closure mutants fail 4/4 at the intended assertion. The failures are assertion
failures, not page errors or timeouts.

### A4. Remaining non-blocking residuals

- **Role extraction is exact-attribute.** The implicit-role derivation covers the current static
  tags (`a[href]`, `summary`, form controls); the explicit-role regex matches a double-quoted,
  single-word `role="..."`. A single-quoted or multi-token role attribute is outside the extractor
  (documented in the QA A.4). The current app uses double-quoted single-word roles.
- **Permission guard is global-shape-specific.** It rejects bracket/optional access on
  `window`/`navigator`/`globalThis`, but a dotted `globalThis.Notification`, `self[...]`, or a
  string-computed property not routed through those globals is not matched (QA A.4). The current
  source uses only `navigator.clipboard`.
- **Record §4.4 wording.** The row still says “every documented static control is present, visible”
  while the documented `#fileInput` is intentionally hidden; the trust §8.1 scopes the claim to
  controls in the Tab order. This is editorial, not a behavior or test error.
- **DOM/Playwright subset, not an AT/accessibility-tree audit; the clipboard denial is a labeled
  double; real OS permission prompts, real picker/network denial, WebKit and live GitHub Actions
  remain outside the matrix. Mermaid/MathJax remain “not implemented / separate approval”.**

### A5. Amended decision, Gate G5 and repository state

**P5-D: APPROVE / PASS (amended; AUD-P5D-01…04 CLOSED; documented residuals carried).** The four
auditor findings and the QA-P5D-01…07 closure are verified for the specified scope, the app is
byte-identical to the audited build, and the strengthened tests catch the requested mutants. The
residuals in A4 are documented limitations, not open P5-D findings.

**Gate G5: NOT DECLARED.** This amendment covers only P5-D. P5-E remains; only the final Phase 5 /
P5-E independent audit on a frozen candidate may declare G5.

- Reviewed HEAD `8a474f0`; app blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`; SHA-256
  `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
  6,374 lines. `git diff 847d743..HEAD -- scripts/notebook-studio.html` is empty. Working tree clean
  before and after this review.
- The only repository change from this amendment is this `Amendment A` section, committed with the
  message `Audit (independent, amendment): Phase 5D findings closed`.
- No app, test, workflow, plan, handoff, record, trust-model, cycle-log, fixture or prior QA/audit
  file was modified; nothing was pushed, merged, reset, cleaned, stashed or switched. All temporary
  mutants and logs were removed.
