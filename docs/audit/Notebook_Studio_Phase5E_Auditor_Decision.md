# Notebook Studio — Phase 5 P5-E final independent audit and Gate G5 decision

Auditor: independent (spawned reviewer; not the P5-E coder, the QA/QC reviewer or any prior-phase
auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`a398f42316565208c6e457af0528b667f3e17cc0` ("P5-E QA closure: unique rollback pin, G5 affirmative
precedence and residuals"), on top of `f8ae500` (QA closure addendum), `36f9ff5` (QA remediation),
`1e0228d` (QA report), `04b5c13` and `accc689` (P5-E coder batch), and the P5-D amendment
`78fea27`. `origin/wp/phase1` is `07630d4`; the branch is ahead and nothing was pushed. The
working tree was clean at the start and end of the audit; the only repository change made by this
review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §8 and Gate G5;
`docs/remediation/Notebook_Studio_Phase5_Handoff.md` §9, §10 and §13;
`docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` §1 identity and §5
(5.1…5.10); `docs/security/Notebook_Studio_Trust_Model.md` §7 and §8;
`tests/phase5-e-static-guards.spec.js`, `tests/helpers.js`;
`docs/audit/Notebook_Studio_Phase5E_QAQC.md` (base report and both closure addenda); and the
P5-A…P5-D auditor decisions for style and carried scope. No plan, app, test, workflow, record,
trust-model or prior QA/audit file was modified.

**P5-E decision: APPROVE / PASS. Gate G5: DECLARED** for the tested scope in §6. The shipped
app is byte-identical to the audited P5-D/P5-C final build; the full committed matrix, the
accessibility/viewport subset, the dependency/offline boundary and the final package evidence are
green; the G4 control and the targeted S6-21 mutants are non-vacuous; and the only open items are
documented guard-depth/documentation residuals, not current application defects or false passes.

**Gate G5 is declared by this independent decision only for the scope, evidence and limitations in
§6–§8.** The record §5.6 currently reads `NOT DECLARED`; after this decision is committed the coder
must update that one line to `DECLARED` and rerun the P5-E guard. That is the expected
record-alignment handoff, not new evidence.

---

## 1. Scope, submission and identity

**Scope:** S6-21 (Phase 5 source invariants), S6-22 (docs/live-identity/plan/G5 map), S6-23
(Phase 5 spec hygiene and row coverage), S6-24 (final package evidence), the final P5-E package, and
the Gate G5 decision. All earlier Phase 5 batches are considered as carried evidence/limitations,
not re-litigated here beyond the final package.

| Item | Independently verified value |
| --- | --- |
| HEAD | `a398f42316565208c6e457af0528b667f3e17cc0` |
| P5-E commit chain | `accc689` (guards/record/docs) → `04b5c13` (app-path control/G4 evidence) → `1e0228d` (QA report) → `36f9ff5` (QA remediation) → `f8ae500` (QA closure addendum) → `a398f42` (final polish) |
| Branch / origin | `wp/phase1` / `origin/wp/phase1` = `07630d4d74e5d75fd0847c122e4bd7a5cc389f2c` (ahead; nothing pushed) |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| App SHA-256 (CRLF working tree) | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| App bytes / CRLF pairs / logical lines | **256,613 / 6,373 / 6,374** |
| Plan git blob / LF SHA-256 | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` / `0ADF89542ACF3B9CDE0EEBD7C94542668CFA3CE1C8CD748B4F84DEF442A17B74` |
| G4 control (`%TEMP%\opencode\notebook-studio-g4.html`) | **241,891 bytes**, SHA-256 `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145`, 6,047 CRLF / 6,048 lines |
| P5-A final control | blob `5ad13720832330c68b487f99c0192e77b4364bdf`; SHA-256 `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246`; 254,087 bytes |
| P5-E spec blob | `c9471a4` (working tree matches HEAD) |
| Node / Playwright | `v24.20.0` / `1.65.1` |

`git diff 847d743..HEAD -- scripts/notebook-studio.html` is **empty** (exit 0);
`git diff 78fea27..HEAD -- notebook_studio_remediation_plan.md` is also empty. The final app is
byte-identical to the P5-C/P5-D final build. The P5-E commit set changes only the P5-E spec, the
implementation record §5 and the cycle log; the QA commits add only their QA report/addenda. No storage
key, `SCHEMA_VERSION`, Studio Bus constant, output-persistence rule, export/import path, dependency,
CDN or permission changed. The app remains one self-contained HTML file with no new runtime
dependency or build step.

**Gate G5 status logic.** S6-22 treats the auditor decision path plus `/auditor/i` + `/decision/i`
provenance and an affirmative `Gate G5: DECLARED` / `Gate G5 is DECLARED` phrase as the declaration
signal. This is a **documentation/process consistency control, not authentication**: the actual
authority is this independently authored decision and the commit history. The guard correctly
requires the record to say `NOT DECLARED` until a decision file exists and says `DECLARED` when it
does; §5.6 is the single record status line. The current record correctly says `NOT DECLARED` at
audit time.

---

## 2. Independently reproduced evidence

All suites were run sequentially; no suite or mutant overlapped the full matrix. The full matrix used
`--workers=2`; stability used `--repeat-each=5 --workers=4`.

| Command | Independently observed result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 208,160 chars** (exit 0) |
| `npx playwright test tests/phase5-e-static-guards.spec.js --reporter=list` | **8/8 passed** (670 ms): S6-21…S6-24 × Chromium/Firefox |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (14.0 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (1.2 s) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (11.0 s) |
| G4 negative control via `NB_APP_PATH` (byte-exact G4) | **4 failed / 4 passed** (687 ms): S6-21 2/2 failed, S6-22 2/2 failed; S6-23 2/2 and S6-24 2/2 passed |
| Stability `--repeat-each=5 --workers=4`, P5-E spec | **40/40 passed** (4.9 s) |
| Full matrix `npx playwright test --workers=2` | **758/758 passed** clean first pass (14.9 min), including rollback 2/2; no timeout or CDN/CORS failure counted |
| `npx playwright test --list` | **758 tests in 23 files** |
| `node --check tests/phase5-e-static-guards.spec.js` / `git diff --check` | **OK / clean** (exit 0) |
| App identity after all runs | **256,613 bytes / `7220600B…` / 6,373 CRLF / 6,374 lines**; blob `84342be…`; working tree clean |

**Environment honesty.** The full-matrix run was a clean first pass: no 60 s CodeMirror boot
timeout and no `fonts.gstatic.com` CORS console noise. No timeout, CDN or environment result was
counted as a pass. The QA report's 13.1/13.2-minute runs and this 14.9-minute run are normal timing
variance; the 758 count is exact.

**G4 control.** The control file was hash-verified before use (241,891 bytes, `7733AD4A…`, 6,047
CRLF, 6,048 lines). It makes S6-21 fail 2/2 (Phase 5 markers/boot guard absent) and S6-22 fail 2/2
(live identity != frozen `EXPECTED_APP`), while S6-23/24 read repository docs and remain green. This
is exactly the expected 4 failed / 4 passed split.

**S6-21 falsification mutants** (temp app copies, `NB_APP_PATH`, removed after use):

| Mutation | Observed |
| --- | --- |
| Boot guard `if (typeof window.CodeMirror === 'undefined')` → `if (false)` | S6-21 **2/2 failed** at the guard marker |
| `const SCHEMA_VERSION = 1;` → `const SCHEMA_VERSION = 2;` | S6-21 **2/2 failed** at the schema pin |
| `role="tablist"` removed | S6-21 **2/2 failed** at the tablist marker |

All three failures were assertion failures, not timeouts. The G4 control plus these mutants show the
source guard is non-vacuous. The app and plan were never edited for a mutant.

---

## 3. Row review

### S6-21 — Phase 5 source invariants

**Exercised.** The spec reads the app from `NB_APP_PATH` or the live path and asserts representative
Phase 5 markers: tablist/tab roles, `aria-selected`, `aria-activedescendant`, `aria-modal`,
`aria-live`, `aria-hidden`, drawer `inert` set/remove, palette open/close/opener and arrow keys, the
900/600 px media queries, the CodeMirror boot guard/panel, the CI workflow syntax/full-suite/artifact
markers, the six storage-key literals, `SCHEMA_VERSION = 1` and
`MAX_SUPPORTED_SCHEMA_VERSION = 1`, selected Phase 1–4 format/Bus/run-gate/disposal/queue/SQL/timeout
markers, the absence of `outputModel:` in the builder, no `window.__nb*` hooks, no `.skip(`/`.only(`
and no Mermaid/MathJax/Katex strings.

**Assessment.** The markers are present in live source/markup; the G4 control and the three targeted
mutants fail 2/2, so the guard is non-vacuous. The guard is representative, not a behavioral freeze:
the tab roving model, palette trap/restore, drawer semantics and live-region behavior are covered by
S6-02/S6-03/S6-04/S6-05 and the full matrix. Record §5.3 states this correctly. The `outputModel`
slice is bounded to the builder; the Phase 4 format rows cover the persisted shape. No current false
pass.

### S6-22 — docs, live identity, plan and G5 map

**Exercised.** `appIdentity()` computes the live app's LF-format git blob, CRLF SHA-256, bytes, CRLF
count and lines, and requires them to equal the frozen `EXPECTED_APP` and the record §5.4 table. It
requires the five batch headings and every row S6-01…S6-24, the unchanged plan blob/SHA, the trust
§7/§8 headings and dependency/integrity/accessibility markers, and the G5 status/decision logic.

**Assessment.** The live identity matches the frozen values and the record; the G4 control fails
S6-22 2/2 on identity. The plan is unchanged. The record/trust markers are present and non-overclaiming:
the accessibility subset is not a full WCAG claim, SRI/CSP are evaluated-not-adopted, the app makes
no offline claim, and Mermaid/MathJax are not implemented. The G5 logic is a content/process control
(AUD-P5E-01), not authentication; the record is correctly `NOT DECLARED` until this decision. The
five-batch check is heading-level; per-batch identities live in record §1.4/§5.4 and the independent
diff.

### S6-23 — Phase 5 spec hygiene and row coverage

**Exercised.** It enumerates every `tests/phase5-*.spec.js` (five current files), rejects `.skip(`,
`.only(`, `test.fixme` and `waitForTimeout(` literals, and requires every S6-01…S6-24 label across
the specs.

**Assessment.** All 24 rows have real `test('S6-XX: …')` titles (P5-A S6-01..07 plus S6-01b; P5-B
08..14; P5-C 15/16/19; P5-D 17/18/20; P5-E 21..24); the five specs are in the 758-test list; no
Phase 5 spec uses the sleeping helpers or a skip/only/fixme. The coverage check is substring-based
and the scan is literal/non-recursive; record §5.7/§5.10 accept this as a guard-depth limitation.
The row titles are real, so there is no current false pass.

### S6-24 — final package evidence

**Exercised.** It slices record §5.5 and requires full matrix, stability, rollback, `--list`, inline
syntax, diff check, byte-exact and identity markers; no case-insensitive `pending`; the pinned
`758/758 passed`, `40/40 passed`, unique `Rollback: **2/2 passed**` and `208,160`; and the exact
G4/P5-A/P5-C blob/SHA/byte identities.

**Assessment.** The section contains the recorded values, the unique rollback marker and the three
control identities; the G4/P5-A/P5-C identities match the committed blobs/temp copies. The guard
pins selected values, not the duration, and is token-based; record §5.10/§5.7 document the scope.
No current false pass.

---

## 4. Findings

### AUD-P5E-01 — Gate G5 status is a content-only process control, not authentication (Informational, actionability: low)

**Evidence.** S6-22 reads `docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md`, requires
`/auditor/i` + `/decision/i` and an affirmative `Gate G5: DECLARED` / `Gate G5 is DECLARED` phrase,
and requires record §5.6 to match. Any file with those markers can flip the expected status; there
is no author, commit, parent or signature verification. The QA report's QA-P5E-01 records this and
the coder's §5.9 correctly calls it an audit-process control, not authentication.

**Impact.** The guard enforces the intended bookkeeping (no record-only declaration; no flip without
a decision document), but the real authority is this independently authored decision and commit
history. This is acceptable for a static single-file project and is not a current application or
gate false-pass.

**Recommendation.** Retain the guard. If desired in a later phase, pin the decision commit hash or
an exact auditor line; otherwise rely on the independent decision/provenance review.

### AUD-P5E-02 — The record's opening status line is stale (Informational, documentation; actionability: medium)

**Evidence.** Record line 3 still says “Status: **P5-A implemented; independent QA/QC and auditor
decision pending.**” although the record contains P5-B…P5-E, §5.6 carries the current Gate G5 status,
and this decision declares G5. The trust-model header similarly describes the Phase 3 baseline; its
§7/§8 are current. The QA report §7 notes these cumulative headers.

**Impact.** A casual reader could read the header as a current pending status. The authoritative
status is §5.6; the full package and this decision are unambiguous. This is editorial, not a false
G5 claim or an application defect.

**Recommendation.** In the coder's post-decision alignment, update record §5.6 to `DECLARED` and
consider updating the opening status line to name the final Phase 5/G5 state; the trust header is
optional.

### AUD-P5E-03 — S6-21/23/24 are representative/token guards, not full behavioral proofs (Informational, guard depth; actionability: low)

**Evidence.** S6-21 checks source markers (some multi-occurrence), S6-23 checks row labels by
substring and scans literal skip/sleep strings, and S6-24 pins selected evidence values/control
identities rather than every duration and count in §5.5. The runtime rows S6-01..S6-20 and the full
matrix carry the behavior; record §5.3/§5.7/§5.9/§5.10 document the limits. The G4 control and the
three S6-21 mutants are non-vacuous.

**Impact.** No current false pass: all 24 rows have real tests, the full 758 matrix passes, and the
G4 control fails as expected. A future single-control marker removal or a token-only evidence edit
could be missed by the static guards; the runtime rows and independent review are the backstop.

**Recommendation.** Keep the current guards for Phase 5; a later phase can add behavioral or
exact-value guards if the maintenance cost is justified.

### AUD-P5E-04 — Carried P5-A…P5-D residuals remain in the declared G5 scope (Informational, carried limitations; actionability: low)

**Evidence.** P5-A's accessibility evidence is the tested DOM/Playwright subset, not full WCAG/AT;
P5-B's AUD-P5B-01..05 (output-region colour, large-plot iframe placement, wording, allow-less CSS
sandbox assertion, plot-only export note) remain low/informational coverage notes; P5-C carries the
documented core-only third-party page-error limitation and the CI-blocked status; P5-D carries the
documented reverse-inventory/permission-guard/console-text depth residuals. None is a current app
defect; the full matrix and G4 control remain green.

**Impact.** G5 is declared for the tested scope in §6, not for full WCAG/AT, real OS permissions,
WebKit, true CDN-denied operation or every theoretical guard shape. The limitations are documented
and do not contradict the Gate G5 criteria.

**Recommendation.** Carry these limitations into any Phase 6/handoff record; no P5-E code or test
change is required.

No blocking finding was found.

---

## 5. Gate G5 map and declaration

Gate G5 (plan §8): “full documented control matrix passes or each unavailable case is blocked with
environment detail; accessibility and viewports have no severe regressions; no false offline
compatibility claims.”

| Gate G5 element | Independent evidence |
| --- | --- |
| Full documented control matrix | **758/758 passed** at `--workers=2` (14.9 min), including P5-A…P5-E rows and rollback 2/2; P5-E 8/8, P5-D 12/12, Phase 4F 6/6, rollback 2/2; stability 40/40; `--list` 758/23; inline syntax 208,160; plan unchanged; app identity frozen. |
| Controls / non-vacuity | G4 negative control **4 failed / 4 passed** (S6-21 2/2, S6-22 2/2; S6-23/24 green); S6-21 boot-guard, schema-version and tablist mutants each fail 2/2. |
| Accessibility and viewports | P5-A S6-01..S6-07 (names/roles, tab model, palette trap/restore, drawers, live regions, AA contrast fixed set, 360/768 overflow) pass; P5-B/P5-C/P5-D runtime rows pass; this is the tested subset, not full WCAG/AT, and no severe regression is observed. |
| No false offline claim | Trust §7.4 and the dependency panel state network access is required on first load and make no offline claim; S6-15/S6-16 and the P5-C evidence cover the missing-CDN/partial-failure boundary. |
| Unavailable cases blocked with detail | Live GitHub Actions is environment-blocked (no runner/`gh`; nothing pushed); WebKit, real OS pickers, real Pyodide/matplotlib/sql.js, true CDN-denied operation and real assistive-technology quality are documented as outside the matrix. |

**Gate G5: DECLARED** for the shipped app blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c` / SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, on the committed
Chromium + Firefox `file://` + loopback HTTP matrix, all rows S6-01…S6-24, the 758-test full
matrix, the stability/rollback/list/inline evidence, the G4 control and the final identity.

The declaration does **not** cover WebKit, real OS picker/permission UX, real
Pyodide/matplotlib/sql.js, true network denial, live GitHub Actions execution, full WCAG/AT
conformance, SRI/CSP adoption or Mermaid/MathJax rendering. Those remain documented limitations.

**Post-decision alignment (required, one line).** The record §5.6 currently reads
`Gate G5 status: NOT DECLARED` because the decision file did not yet exist at audit-run time. After
this decision is committed, the coder must change only that line to `DECLARED` and rerun the P5-E
guard (and preferably the full matrix). The 758/758 evidence above was captured on the
pre-declaration record; the decision itself is the event that flips S6-22's expected status. This is
the expected process handoff, not new evidence or an application change.

---

## 6. Carried limitations and fixed/deferred/blocked/not-run

**Fixed / verified.** S6-21…S6-24 are implemented; the G4 control and S6-21 mutants fail as
intended; the app is byte-identical; the plan is unchanged; the full matrix, stability, rollback,
list, inline syntax, spec parse and diff check are green; the P5-A…P5-D batch decisions and their
amendments remain the evidence for those rows.

**Deferred / carried.** AUD-P5E-01…04; P5-B AUD-P5B-01..05; P5-C partial core-only page errors and
CI-blocked status; P5-D reverse-inventory/permission-guard/console-text depth residuals; P5-A
accessibility subset/non-claim. None is a current application defect.

**Blocked.** Live GitHub Actions execution (no runner/`gh`, nothing pushed); real OS permission
prompts, true CDN-denied operation, WebKit, real Pyodide/matplotlib/sql.js and real AT/screen-reader
quality are outside the matrix.

**Not run.** No live GitHub Actions run, artifact upload, branch-protection result, real OS
picker/permission prompt, WebKit run, real Pyodide/matplotlib/sql.js runtime or AT audit was
possible/attempted. None is counted as a pass.

Additional non-guarantees: no full WCAG 2.2 conformance, no offline execution, no SRI/CSP adoption,
no Mermaid/MathJax rendering. The app remains one self-contained HTML file with no new runtime
dependency and no output persistence.

---

## 7. Repository state and deliverable

- HEAD `a398f42…`; app blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`; SHA-256
  `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
  6,374 lines. `git diff 847d743..HEAD -- scripts/notebook-studio.html` is empty. Plan blob
  `9941b6ba…` / LF SHA `0ADF8954…` unchanged. Working tree clean before and after this review.
- The only repository change made by this review is this report, committed alone with the message
  `Audit (independent): Phase 5E final decision and Gate G5`.
- No app, test, workflow, plan, handoff, record, trust-model, cycle-log, fixture or prior QA/audit
  file was modified by this review; nothing was pushed, merged, reset, cleaned, stashed or switched.
  All temporary mutants and logs were removed.

**P5-E: APPROVE / PASS. Gate G5: DECLARED.**
