# Notebook Studio — Phase 5 P5-C independent auditor decision

Auditor: independent (spawned reviewer; not the P5-C coder, the QA/QC reviewer or any prior-phase
auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`a3cfe95f8f3f9533ac9f4fc6193c3b2ec62a981a` ("QA: Phase 5C remediation closure"), on top of
`8190d19` (P5-C QA remediation), `a213b6a` (QA report), `b817a54` (P5-C coder batch) and `a611709`
(P5-B auditor decision). `origin/wp/phase1` is `07630d4`; the branch is 20 commits ahead and nothing
was pushed. The working tree was clean at the start and end of the audit; the only repository change
made by this review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §8 and Gate G5;
`docs/remediation/Notebook_Studio_Phase5_Handoff.md` §7 and §10; `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md`
§3 (including §3.7); `docs/audit/Notebook_Studio_Phase5C_QAQC.md` (the base report and its
`8190d19` closure addendum); `docs/security/Notebook_Studio_Trust_Model.md` §7;
`tests/phase5-c-dependency-ci.spec.js`, `tests/helpers.js`; `.github/workflows/playwright.yml`; and
`docs/audit/Notebook_Studio_Phase4F_Auditor_Decision.md` for style/scope precedent. No plan, app,
test, workflow, record, trust-model or prior QA/audit file was modified.

**P5-C decision: APPROVE WITH FINDINGS.** The shipped CodeMirror boot guard is real, is the first
statement of the application IIFE, returns before `loadState()`, performs no storage access, shows a
truthful dependency panel, focuses it, marks the background `inert`/`aria-hidden` and keeps Tab on
the panel. The exact dependency inventory is unchanged from the P5-A final and the SRI/CSP decision
is documented as evaluated but not adopted. The workflow runs the inline-syntax check and the full
Chromium + Firefox suite and uploads the report. The prior-batch control discriminates, every
required command reproduces green, and the independent mutants catch the batch's core claims.

The findings AUD-P5C-01…06 are coverage/guard-depth residuals, not a current application defect, a
storage/schema/Bus change, a false test pass or a false Gate G5 claim. AUD-P5C-01 is the most
material: a core-only CodeMirror failure still shows the panel and leaves storage alone, but produces
third-party mode-script page errors that the committed all-assets-blocked fixture does not exercise.
It is recorded for P5-E/follow-up rather than treated as a reason to reject P5-C's tested contract.

**Gate G5 is NOT declared by this report.** Only the final Phase 5 / P5-E independent audit on a
frozen candidate may declare G5. The record, cycle log and both QA reports correctly leave G5
pending; nothing in this document is a G5 declaration.

---

## 1. Scope, submission and identity

**Scope reviewed:** S6-15 (missing essential CDN), S6-16 (dependency inventory and SRI/CSP decision)
and S6-19 (CI coverage), plus the shipped-app change those rows require: the boot guard, the failure
panel, and its focus/inert/Tab-trap treatment. P5-A/P5-B/P5-D/P5-E are context only.

| Item | Independently verified value |
| --- | --- |
| HEAD | `a3cfe95f8f3f9533ac9f4fc6193c3b2ec62a981a` |
| Parent chain | `8190d1932f115b743c0b75b1382e4fba123d73dc` → `a213b6a34e22a87208b15bca48d0c4874769d6a5` → `b817a5447c60daa8d67b32e87c3307828fa92abd` |
| Branch / origin | `wp/phase1` / `origin/wp/phase1` = `07630d4d74e5d75fd0847c122e4bd7a5cc389f2c` (20 ahead) |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| App SHA-256 (CRLF working tree) | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| App bytes / CRLF pairs / logical lines | **256,613 / 6,373 / 6,374** |
| P5-A/P5-B final control (`%TEMP%\opencode\notebook-studio-p5a-final.html`) | blob `5ad13720832330c68b487f99c0192e77b4364bdf`; SHA-256 `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246`; **254,087 / 6,304 / 6,305** |
| P5-C spec blob | `c3c8f875eb6fb02e068c0dcfdae1dd5d9292274f` |
| Workflow blob | `0f9cba2de6e0ed43f8388c19a616086be87afe74` |
| Trust-model blob | `8202689bb1a85d21baf2d8d5c3088398be872c41` |
| Plan blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |
| Node / Playwright | `v24.20.0` / `1.65.1` |

The app identity is the recorded `84342be…` / `7220600B…` / 256,613 bytes / 6,373 CRLF / 6,374 lines.
The CRLF working-tree SHA-256 and byte/CRLF/line counts match record §1.4 and §3.7 exactly; the LF
content hashes to the recorded git blob. The prior-batch control file was hash-verified before use
(254,087 bytes, `AE964E5C…`, 6,304 CRLF, 6,305 lines; LF blob `5ad1372…`).

**Diff confinement.** The P5-A final blob to HEAD app diff is **69 insertions and 0 deletions**,
confined to three additions:

1. `.dependency-failure` / `.dependency-failure-card` CSS (theme tokens, fixed overlay, `z-index:
   3000`).
2. The hidden `#dependencyFailure` `role=alert` panel markup with the truthful failure copy.
3. The boot guard at the top of the application IIFE, including panel focus, background
   `inert`/`aria-hidden` and the capture-phase Tab trap.

No storage key, `STATE_KEY`, `SCHEMA_VERSION`/`schemaVersion`, Studio Bus constant, output
persistence, export format, editor lifecycle, run generation, Pyodide queue, SQL scope or
single-file packaging line changed. `git diff --check` is clean. The app is still one self-contained
HTML file with no new runtime dependency, CDN, framework or build step.

**Invariants re-checked in the live source:** `STATE_KEY = 'np_notebook_state'`,
`SCHEMA_VERSION = 1`, `BUS_SCHEMA_VERSION = 2`; the only `np_*` keys are `np_notebook_state`,
`np_notebook_state_recovery`, `np_theme` and `np_layout_width`; the Phase 4 `gemini_studio_*` keys are
unchanged; outputs are not persisted. The exact 22-reference HTTPS set is identical to the P5-A
final (no version/tag changed and no URL added or removed).

**Guard inspection (independent).** The guard condition is at character 48,480, immediately after
`'use strict';`; only its explanatory comment lies between. `loadState();` is at character 255,553.
No `localStorage` or `sessionStorage` token occurs in the guard block, and the guard contains no
`loadState` or editor call. It is the first executable statement of the IIFE and returns before
state load, editor creation, storage access and app bindings. The panel is `role=alert`, is given
`tabindex="-1"`, takes focus, and every other body child except `SCRIPT` is set `inert` and
`aria-hidden="true"`; a capture-phase `keydown` handler prevents Tab and returns focus to the panel.
The panel text says CodeMirror could not be loaded, that network access is required on first load,
that no notebook was opened and that browser storage was not modified, and asks the user to reload.
It makes **no offline-execution claim**; the string `offline` does not occur in the app.

---

## 2. Independently reproduced evidence

All suites were run sequentially; no other suite, mutant or probe overlapped the full matrix. The
full matrix used `--workers=2`, stability used `--repeat-each=5 --workers=4`, and the batch/control
runs used the default workers.

| Command | Independently observed result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 208,160 chars** (matches the record) |
| `npx playwright test tests/phase5-c-dependency-ci.spec.js --reporter=list` | **8/8 passed** (5.5 s): S6-15 4/4 (2 origins × 2 browsers), S6-16 2/2, S6-19 2/2 |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (563 ms) |
| Prior-batch control via `NB_APP_PATH` (hash-verified P5-A final) | **6 failed / 2 passed** (3.2 s): S6-15 4/4 failed at the source-order assertion (`guardIndex = -1`, line 56); S6-16 2/2 failed at the guard marker (line 155); S6-19 2/2 passed; no timeouts |
| `npx playwright test tests/phase5-c-dependency-ci.spec.js --repeat-each=5 --workers=4` | **40/40 passed** (21.0 s) |
| `npx playwright test --workers=2 --reporter=line` | **738/738 passed** clean first pass (14.5 min), including rollback; no timeout and no CDN/CORS failure counted |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (4.9 s) |
| `npx playwright test --list` | **738 tests in 21 files** |
| `node --check tests/phase5-c-dependency-ci.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| App identity after all runs | **256,613 bytes / `7220600B…` / 6,373 CRLF / 6,374 lines**; blob `84342be…`; working tree clean |

**Environment honesty.** This host produced a clean full-matrix first pass: no 60 s CodeMirror boot
timeout and no `fonts.gstatic.com` CORS console noise. The counts above are executed assertions, not
retries, and no timeout or environment failure was counted as a pass. The record's 16.4-minute full
matrix and this 14.5-minute run are normal timing variance, not a count discrepancy.

**Control assessment.** The control is the P5-A/P5-B final app (the P5-B batch changed no shipped
behavior), so the expected split is S6-15 4/4 failed, S6-16 2/2 failed and S6-19 2/2 passed. The
control file was hash-verified before use. S6-15 failed before navigation at the source-order check
because the control has no guard; S6-16 failed at the guard marker; S6-19 reads the current
repository workflow and correctly passes. No failure was a timeout or an environment error.

---

## 3. Row-by-row review

### S6-15 — missing essential CDN

**Exercised.** `page.route('**/codemirror/**', route.abort())` blocks the CodeMirror stylesheet,
core script, every mode and every addon on both `file://` and loopback HTTP, in Chromium and Firefox.
The panel is visible with the required truthful text; the panel owns focus; at least one background
sibling is inert and `#btnNewNotebook` cannot take focus; Tab stays on the panel. There is no
`.CodeMirror` and no `.notebook-cell`. An init script seeds the state and instruments
`localStorage.setItem`; `__storageWrites` is empty, the key set is exactly `['np_notebook_state']`
and the seeded value is unchanged. `pageErrors` is empty; every console error contains `codemirror`
in its text or location URL; at least one CodeMirror request failed. Restoring the route and
reloading boots `solo.nb` and hides the panel. There is no `.skip`/`.only`/`fixme` and no fixed
sleep.

**Strength.** The guard-removal, guard-after-`loadState`, no-focus and write-then-remove mutants all
fail (see §4). The source-order and final-state checks are real. The route double is a labeled
API-boundary fixture, as the record states.

**Gaps.** The fixture aborts the whole `codemirror/**` set. A core-only failure still shows the
panel, inerts the background and writes nothing, but the mode/addon scripts execute against an
undefined global and throw before the body guard: my probe observed **11 `CodeMirror is not
defined` page errors** in both Chromium and Firefox (AUD-P5C-01). The no-write instrumentation wraps
only `Storage.prototype.setItem`; a remove/restore through `removeItem` plus the named-property
setter passes 8/8 (AUD-P5C-02). The inert assertion requires at least one sibling and one specific
button, not the whole background; inerting only the header passes 8/8 (AUD-P5C-03). The panel's
offline-claim negative is not pinned; adding “Works fully offline.” passes 8/8 (AUD-P5C-04). Console
correlation is textual; an app error containing “codemirror” passes 8/8 (AUD-P5C-06, already
disclosed by QA).

### S6-16 — dependency inventory and integrity decision

**Exercised.** The exact 19-URL external tag set equals the expected list; every one of the 22
HTTPS references in the file matches the pinned allowlist; no `@latest`, `/latest/`, `/master/` or
`/main/` occurs. The Pyodide and sql.js lazy-loader strings are exact. There are zero
`integrity="sha…` attributes, no CSP before the first `<script`, exactly two
`Content-Security-Policy` occurrences (the CSS-preview and JS-runner `srcdoc` metas), and no
document-level CSP. The trust model contains the pinned inventory markers, the exact sentence
“Subresource Integrity and a strict Content-Security-Policy are **evaluated but not adopted**” and
the “separate, separately tested work” text; the record contains the corresponding inventory and
“not adopted” text. No uppercase `ADOPTED` claim appears near SRI/CSP.

**Independently checked.** The live app's 19 tag URLs and 22 total HTTPS references match the
expected set; the trust-model table lists CodeMirror 5.65.16, js-yaml 4.1.0, marked 12.0.2,
DOMPurify 3.5.1, Pyodide 0.25.1, sql.js 1.10.3 and Google Fonts. The P5-A final and the current app
have identical HTTPS reference sets, so no dependency was upgraded. The 5.65.17 xml-mode mutant is
caught 2/2 at the tag-set equality.

**Gaps.** The assertion sorts both arrays, so the spec comment's “or reordered dependency fails” is
not true; order is not pinned. The HTTPS allowlist is prefix-based, so a *new* URL under an allowed
prefix would pass even though the comment says it catches a URL added anywhere. The SRI-absence
regex matches only a double-quoted `integrity="sha…` with a leading whitespace; a single-quoted or
unspaced SRI attribute would evade it. These are guard-depth notes (AUD-P5C-05), not current
defects: the live app has the exact set and zero SRI.

### S6-19 — CI coverage

**Exercised.** The workflow contains `node tests/check-inline-syntax.mjs`, a bare
`run: npx playwright test` (not a spec path), `chromium firefox` installation,
`upload-artifact@v4`, the `playwright-report/` path and `if: ${{ !cancelled() }}`. The record marks
live GitHub Actions execution as environment-blocked. A spec-subset workflow mutation fails the
row (QA reproduced it; the static guard is non-vacuous by inspection).

**Environment status.** GitHub Actions was **not executed** here: the `gh` CLI is not installed and
the branch is 20 commits ahead of `origin/wp/phase1` (nothing pushed). The workflow file and the
same local commands are verified; this is honestly **blocked**, not a pass. The workflow triggers
only on `wp/phase1`; updating the trigger after merge is a deliberate follow-up, outside P5-C.

---

## 4. Independent falsification and probes

Mutants were applied to copies under `%TEMP%\opencode\`; no tracked file was edited. App mutants
used `NB_APP_PATH`. Every targeted row ran on both browsers and, for S6-15, both origins. “Survivor”
means the targeted row still passed.

| # | Temporary mutation | Targeted row | Observed | Interpretation |
| --- | --- | --- | --- | --- |
| a | Remove the boot guard | S6-15 / S6-16 | **6 failed / 2 passed**; S6-15 4/4 failed at `guardIndex = -1`, S6-16 2/2 failed at the guard marker; S6-19 2/2 passed | Caught; the guard/panel evidence is non-vacuous |
| b | Change `mode/xml/xml.min.js` 5.65.16 → 5.65.17 | S6-16 | **2 failed / 6 passed**; S6-16 2/2 failed at tag-set equality (line 187) | Caught; exact inventory is real |
| c | Move the guard to immediately after `loadState();` | S6-15 | **4 failed / 4 passed**; S6-15 4/4 failed at `guardIndex < loadStateIndex` (line 58) | Caught; source ordering is real |
| d | Remove the panel focus/inert/Tab block but keep the panel visible | S6-15 | **4 failed / 4 passed**; S6-15 4/4 failed at `toBeFocused` (line 91) | Caught; focus/inert contract is real |
| e | Write then remove `np_theme` before the guard | S6-15 | **4 failed / 4 passed**; S6-15 4/4 failed at `storage.writes` (line 122) | Caught; the `setItem` instrumentation is real |
| f | Inject `console.error('Failed to load resource: injected app error')` | S6-15 | **4 failed / 4 passed**; S6-15 4/4 failed at the CodeMirror correlation (line 131) | Caught; the remediation closed the original allowlist blind spot |
| g | Add “Works fully offline.” to the panel copy | S6-15 / S6-16 | **8/8 passed** | **SURVIVOR** — no negative offline-claim assertion (AUD-P5C-04) |
| h | Inert only the `app-header` child | S6-15 | **8/8 passed** | **SURVIVOR** — the inert check is partial (AUD-P5C-03) |
| i | `removeItem` + named-property restore before the guard | S6-15 | **8/8 passed** | **SURVIVOR** — the no-write proof is `setItem`-only (AUD-P5C-02) |
| j | `console.error('… codemirror app error')` | S6-15 | **8/8 passed** | **SURVIVOR** — textual correlation residual (AUD-P5C-06) |
| k | **Probe:** route-abort only `codemirror.min.js` (core), leave modes/addons available | S6-15 scenario | Panel visible; 8 inert siblings; 0 storage writes; key set `['np_notebook_state']`; 1 CodeMirror request failed; **11 page errors “CodeMirror is not defined”** in Chromium and Firefox; Chromium also logs the blocked core URL | **AUD-P5C-01** — core-only partial failure is outside the all-assets fixture |

The required classes (remove the guard, re-pin a mode, move the guard after `loadState`, remove the
focus/inert block) are all caught. The four survivors map to AUD-P5C-02/03/04/06; the probe maps to
AUD-P5C-01. All temporary files were removed after the runs; the working tree and app identity were
re-verified clean.

---

## 5. Findings

### AUD-P5C-01 — Core-only CDN failure produces third-party page errors that S6-15 does not cover (Low, coverage/load order; actionability: High)

**Evidence.** My probe blocked only `**/codemirror.min.js` (the essential core) and left every mode
and addon available. In both Chromium and Firefox the panel appeared, the background was inert (8
siblings), `__storageWrites` was empty, the key set was exactly `['np_notebook_state']` and the
seeded value was unchanged — but the mode/addon scripts executed against an undefined `CodeMirror`
global and produced **11 uncaught `CodeMirror is not defined` page errors**. The committed S6-15
aborts `**/codemirror/**` (core, modes and addons), so no mode script runs and its `pageErrors`
empty assertion passes. The record §3.3 discloses the all-set abort (“so no mode script runs
against an undefined global”) and §3.6 says true CDN denial is outside the matrix, but it does not
record the core-only consequence. The handoff row's “does not throw a page error” is therefore
demonstrated only for the all-assets-blocked case; the app's own guard does not throw.

**Impact.** In a plausible partial-CDN/version-mismatch failure the user still gets the correct
panel and storage is untouched, but the console contains uncaught third-party errors. This is a
graceful-failure quality and coverage gap, not a data, storage, security or user-facing failure.

**Recommendation.** Add a core-only route-abort variant to S6-15 (or a P5-E guard), then either
document the third-party page errors as an accepted environment effect or load modes/addons after
the guard / attach `onerror` handling so the essential-only failure is also error-clean. Keep the
current all-assets test.

### AUD-P5C-02 — The no-write proof instruments only `setItem` and does not require the guard to be the first statement (Low, coverage; actionability: Medium)

**Evidence.** S6-15 wraps `Storage.prototype.setItem` and asserts `__storageWrites` is empty. A
temporary app that read the seeded state, called `localStorage.removeItem('np_notebook_state')` and
restored it through the named-property setter before the guard passed **8/8**: the final key
set/value were identical and the `setItem` wrapper recorded nothing. The same mutant also places
statements before the guard; S6-15 checks only `guardIndex < loadStateIndex`, so “first statement”
is not enforced. The shipped guard has no storage access and is first after `'use strict'`, so the
current build is correct; the evidence is narrower than the “zero app writes” wording.

**Impact.** A future regression that writes/removes storage through `removeItem`, `clear` or a named
property before the guard, or that adds a side-effecting statement before the guard, could pass the
row while the guard is no longer the first statement.

**Recommendation.** Instrument `getItem`, `setItem`, `removeItem` and `clear` (or count all
`Storage` calls) and assert the guard region contains no storage token and is the first executable
statement of the IIFE, in addition to the final key/value check. Keep the required `setItem`
mutant.

### AUD-P5C-03 — The inert assertion covers one sibling and one button, not the whole background (Low, coverage; actionability: Medium)

**Evidence.** S6-15 counts `inertSiblings > 0` and verifies that `#btnNewNotebook` cannot take
focus. A temporary app that set `inert`/`aria-hidden` only on the `app-header` (the child that
contains that button) passed **8/8**; the rest of the shell remained programmatically focusable.
The shipped guard marks every non-panel/non-script body child, so the current build is correct.

**Impact.** A partial-inert regression — for example a loop that stops after the header — would
still pass while background controls remain reachable by script or by a browser whose Tab trap is
bypassed.

**Recommendation.** Assert that every eligible `document.body.children` entry (non-panel,
non-script) has `inert`, or enumerate the background focusables and assert none can take focus. Keep
the specific `#btnNewNotebook` probe as a secondary check.

### AUD-P5C-04 — The panel is not asserted free of an offline claim (Low, coverage; actionability: Medium)

**Evidence.** S6-15 requires positive substrings from the panel (“CodeMirror could not be loaded”,
“network access on first load”, “No notebook was opened”, “browser storage was not modified”);
S6-16 checks the trust model's “no offline-execution claim” phrase and the app's guard/panel
markers, but neither row checks the shipped panel for a contradictory claim. Adding “Works fully
offline.” to the panel passed **8/8**. The current copy makes no offline claim and is truthful.

**Impact.** A future copy change could introduce a false offline/offline-compatibility claim while
both rows stay green — the exact claim Gate G5 says must not exist.

**Recommendation.** Pin the exact panel copy, or assert the panel text does not match
`offline|off-line|without (a )?network|no (internet|network)` and still contains the required
truthful sentences. Keep the trust-model phrase check.

### AUD-P5C-05 — S6-16's textual guard is narrower than its comment (Informational, guard depth; actionability: Low)

**Evidence.** The expected tag arrays are both `.sort()`ed before equality, so the comment “or
reordered dependency fails this equality” is false; order is not pinned. The “every HTTPS
reference” allowlist is prefix-based, so a new URL under an allowed prefix (for example another
CodeMirror 5.65.16 addon) would pass despite the comment “catches a URL added anywhere.” The
SRI-absence regex matches only a double-quoted `integrity="sha…` with a leading whitespace; a
single-quoted or unspaced attribute would evade it. The current app has the exact 19-URL tag set,
the exact 22-reference HTTPS set, zero SRI attributes and the exact decision text, so none of this
is a current defect.

**Impact.** A future dependency or attribute regression in one of these shapes could pass the static
guard; the full matrix would still catch a functionally broken reorder, and the runtime inventory is
currently exact.

**Recommendation.** Correct the comment (or compare unsorted arrays), use an exact expected set for
lazy URLs where feasible, and assert the absence of any `integrity` attribute (not only the
double-quoted `sha…` shape). Keep the exact decision-text pin.

### AUD-P5C-06 — Console correlation is textual; a self-labelled app error containing “codemirror” passes (Informational, residual; actionability: Low)

**Evidence.** The remediation correctly catches `console.error('Failed to load resource: injected
app error')` 4/4 (no CodeMirror correlation). But a temporary `console.error('… codemirror app
error')` passed **8/8**, because the per-entry check requires only that the text or location URL
contain `codemirror`. QA's addendum already discloses this narrow residual. `pageErrors` remain
separately unfiltered and empty in the shipped blocked-boot case.

**Impact.** A future app console error that happens to mention CodeMirror could be mistaken for the
expected blocked-resource noise. It is not a current app defect.

**Recommendation.** Correlate each allowed console entry to the actual failed CodeMirror request URL
(or a request-id/allowance list) instead of a substring, or separate the app-error channel from the
blocked-resource channel.

---

## 6. QA-P5C-01…07 status and fixed/deferred/blocked/not-run

| QA finding | Status in this audit | Independent check |
| --- | --- | --- |
| QA-P5C-01 guard order/no-write | **CLOSED for the required `setItem` mutant; residual AUD-P5C-02** | Guard-after-`loadState` fails 4/4; write-then-remove fails 4/4 at `storage.writes`; remove/restore via `removeItem` + named property survives 8/8 |
| QA-P5C-02 console allowlist | **CLOSED for the required injected error; residual AUD-P5C-06** | Injected “Failed to load resource: injected app error” fails 4/4 at the correlation; a `codemirror`-containing app error survives 8/8 |
| QA-P5C-03 exact inventory | **CLOSED** | xml 5.65.17 fails 2/2 at tag-set equality; live 19/22 references match |
| QA-P5C-04 decision text | **CLOSED** | Exact trust-model/record phrases present; uppercase `ADOPTED` absent; the panel-copy negative remains AUD-P5C-04 |
| QA-P5C-05 CSP count | **CLOSED** | Exactly 2 `Content-Security-Policy` occurrences, both `srcdoc`; no CSP before the first script; count is still a textual proxy (AUD-P5C-05) |
| QA-P5C-06 focus/inert panel | **CLOSED for focus/one-sibling/one-button; residual AUD-P5C-03** | Removing the focus/inert block fails 4/4 at `toBeFocused`; inerting only the header survives 8/8 |
| QA-P5C-07 wording | **CLOSED** | Record says “no GitHub Actions runner in this environment”; network availability is not misstated |

**Fixed.** The P5-C guard/panel/focus/inert behavior and the workflow coverage are implemented and
green on the final bytes; the QA findings' required mutants are caught.

**Deferred.** AUD-P5C-01…06 are recorded for P5-E or a follow-up; the workflow's branch trigger is
a deliberate merge-time follow-up. None is a current application defect.

**Blocked.** Live GitHub Actions execution (no runner/`gh`, nothing pushed); true CDN-denied
operation and a core-only partial failure are outside the committed fixture (AUD-P5C-01); WebKit,
real Pyodide/matplotlib/sql.js and real OS pickers remain outside the matrix.

**Not run.** No GitHub Actions run, artifact upload, branch-protection result or live CI observation
was possible. The workflow file and local equivalents are the evidence; this is not counted as a
pass.

**Verdict on blocking.** No blocking application defect was found. The shipped app shows the
truthful panel, writes no storage, focuses/inerts and traps Tab in the tested blocked boot; the
core-only page errors are third-party script noise with the panel and storage contract intact.
AUD-P5C-01 is the item P5-E should not lose; if P5-E treats “no page error” literally for the core
URL, it must close that gap before the final gate.

---

## 7. Gate G5 status

**Gate G5: NOT DECLARED.** This decision covers only P5-C. P5-A/P5-B are earlier batches, P5-D
(control inventory/permissions/Mermaid decision) and P5-E (static guards, docs/identity, final
package) remain. Only the final Phase 5 / P5-E independent audit on a frozen candidate may declare
G5; the record and cycle log correctly leave it pending, and nothing in this report is a G5
declaration.

---

## 8. Carried limitations and non-guarantees

- S6-15 is a labeled Playwright route-abort double, not a real offline machine; the whole
  `codemirror/**` set is aborted. Fonts and the other optional libraries (marked, DOMPurify,
  js-yaml, Pyodide, sql.js) are not blocked in S6-15; their fail-closed/lazy errors are covered by
  earlier phases. A core-only failure produces the third-party page errors in AUD-P5C-01.
- Live GitHub Actions was not executed; the workflow is branch-scoped to `wp/phase1`. No artifact,
  runner or branch-protection result was observed.
- Console correlation is textual (AUD-P5C-06); storage instrumentation is `setItem`-only
  (AUD-P5C-02); the inert assertion is partial (AUD-P5C-03); the panel's offline-claim negative is
  not pinned (AUD-P5C-04); S6-16 is a textual guard with the depth notes in AUD-P5C-05.
- The committed matrix is Chromium + Firefox on `file://` and loopback HTTP. WebKit, real OS
  pickers, real Pyodide/matplotlib/sql.js, real network denial and real assistive-technology
  announcement quality remain outside the matrix.
- Phase 5 accessibility is the tested DOM/Playwright subset from P5-A, not full WCAG 2.2
  conformance. Phase 5 UI-state evidence from P5-B uses labeled API-boundary doubles.
- The app requires network access on first load and makes no offline-execution claim. No output is
  persisted; storage keys, schema, Studio Bus and export formats are unchanged.

The approval is for the tested P5-C scope, not for the untested browsers, real network denial,
live CI or the full Gate G5 package.

---

## 9. Repository state and deliverable

- HEAD `a3cfe95…`; app blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`; SHA-256
  `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
  6,374 lines. Plan blob `9941b6ba…` unchanged. Working tree clean before and after this review.
- The only repository change made by this review is this report, committed alone with the message
  `Audit (independent): Phase 5C decision`.
- No app, test, workflow, plan, handoff, record, trust-model, cycle-log, fixture or prior QA/audit
  file was modified; nothing was pushed, merged, reset, cleaned, stashed or switched. All temporary
  mutants, probes and logs were removed.

**P5-C: APPROVE WITH FINDINGS. Gate G5: NOT DECLARED.**
