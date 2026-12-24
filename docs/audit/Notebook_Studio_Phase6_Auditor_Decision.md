# Notebook Studio — Phase 6 final independent audit and Gate G6 decision

Auditor: independent (spawned reviewer; not the Phase 6 coder, not the QA/QC reviewer and not any
prior-phase auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`,
HEAD `2c87345c6dbcb0bb9a0b427ad40fbf8a5e1764ef` ("QA: Phase 6 remediation closure"). Submission:
Phase 6 commits `7abbf85` (frozen candidate, final package and handoff), `b7614a0` (audited line
endings pinned), `750a16e` (portable reconstruction), `8cd477d` (QA remediation), with independent
QA `4eff869` (PASS WITH FINDINGS) and `2c87345` (PASS closure), parent `2465af0` (Gate G5 close).
The working tree was clean at the start and after every run; the only repository change made by
this review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §9, §11 and Gate G6;
`docs/remediation/Notebook_Studio_Phase6_Handoff.md`; `..._Phase6_Implementation_Record.md`;
`..._Final_Report.md`; `..._Phase6_Evidence_Index.md`; `..._Phase6_Checksums.sha256`;
`tests/phase6-final-package.spec.js`; `.gitattributes`; `docs/audit/Notebook_Studio_Phase6_QAQC.md`
(base report and closure addendum); and the Phase 5E auditor decision for style and carried scope.
No plan, app, test, record, prior QA/audit report or fixture was modified.

**Phase 6 decision: APPROVE / PASS. Gate G6: DECLARED** for the tested scope in §7. The frozen app
is byte-identical to the Phase 5 final build; the full committed matrix, patch reconstruction in
both line-ending modes, all nine checksums, the 20 issue dispositions, the rollback procedure and
the Gate G6 map were independently reproduced; the guards are non-vacuous under targeted mutants;
and the only open items are documented carried limitations, not current application defects or
false passes.

**Gate G6 is declared by this independent decision only for the scope, evidence and limitations in
§6–§8.** Record §7 still reads `Gate G6 status: NOT DECLARED` at audit-run time; after this
decision is committed the coder must update that one line to `DECLARED`, refresh the record
checksum, and rerun S7-08/S7-05. That is the expected record-alignment handoff, not new evidence
(AUD-P6-04).

---

## 1. Scope, submission and identity

**Scope:** the frozen candidate, the baseline-to-final diff, the issue-by-issue dispositions, the
raw patch and its reconstruction proof, the checksums/evidence index/deliverable resolution, the
safe-rollback procedure and the Gate G6 map. Phase 1–5 batches are treated as carried evidence and
limitations; the behavioral gate evidence was re-run on this one frozen candidate rather than
substituted from an earlier build.

| Item | Independently verified value |
| --- | --- |
| HEAD | `2c87345c6dbcb0bb9a0b427ad40fbf8a5e1764ef` |
| Phase 6 chain | `7abbf85` → `b7614a0` → `750a16e` → QA `4eff869` → `8cd477d` → QA `2c87345` |
| Parent (Gate G5 close) | `2465af0` |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| App SHA-256 (audited CRLF checkout) | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| App bytes / CRLF pairs / logical lines | **256,613 / 6,373 / 6,374** |
| App canonical LF SHA-256 / bytes | `85DB8DF95468AA246934C894A25E2E8907B7A2CD7B22DBF79D8DB276730E1440` / **250,240** |
| Baseline commit / app blob | `8321e8c` / `d0dddc013c760e3047907d3c7948cede9be85a5a` |
| Baseline fixture blob / SHA-256 / bytes | `d0dddc01…` / `259C0A7ED880E90C34E2409696494A83CFD59326E33CEA4CC1914AF9770AD944` / **111,401** (raw LF, 0 CRLF) |
| Plan git blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |
| P5-close app blob (`2465af0`) | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (identical) |
| G4 negative control (`%TEMP%\opencode\notebook-studio-g4.html`) | 241,891 bytes / SHA-256 `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` |
| Node / Playwright | `v24.20.0` / `1.65.1` |

`git diff 847d743..HEAD -- scripts/notebook-studio.html` is **empty** (0 lines); the freeze holds.
The immutable baseline fixture hashes to the baseline blob and is 111,401 raw LF bytes.
`git diff 2465af0..HEAD` is **10 files, +6,691/-0**: nine additions (`.gitattributes`, the Phase 6
handoff, record, final report, patch, evidence index, checksums, guard spec and the independent QA
report) plus a 6-line cycle-log append. The only **modified** path is
`docs/remediation/Notebook_Studio_Cycle_Log.md`; there is no app, plan, fixture, prior-phase record
or prior QA/audit change.

`.gitattributes` acts as claimed: the app/plan/specs/docs are `text eol=crlf`, the baseline fixture
is `-text` (raw LF preserved) and the raw patch is `-text -whitespace` (byte-faithful whitespace).

---

## 2. Independently reproduced evidence

Environment: Windows host, Node `v24.20.0`, Playwright `1.65.1`; Chromium and Firefox projects on
`file://` and loopback HTTP. Suites were run sequentially; the full matrix used `--workers=2` and
stability used `--repeat-each=5 --workers=4`. No timeout, retry or environment-noise result was
counted as a pass.

| Command / check | Independently observed result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK**, `inline script 1: OK (208160 chars)`, exit 0 |
| `node --check tests/phase6-final-package.spec.js` | parse clean, exit 0 |
| `npx playwright test tests/phase6-final-package.spec.js` | **18/18 passed** (1.7 s; 9 tests × 2 projects) |
| `npx playwright test tests/phase6-final-package.spec.js --repeat-each=5 --workers=4` | **90/90 passed** (5.8 s) |
| `npx playwright test tests/phase1-rollback.spec.js` | **2/2 passed** (5.8 s; 1 test × 2 projects) |
| `npx playwright test --list` | **776 tests in 24 files** |
| `NB_APP_PATH=<G4 control> npx playwright test tests/phase5-e-static-guards.spec.js` | **4 failed / 4 passed** (708 ms): S6-21 2/2 and S6-22 2/2 failed; S6-23/S6-24 2/2 passed |
| `npx playwright test --workers=2` | **776/776 passed** (15.2 min, exit 0); no real timeout, retry or failure |
| `git diff --check` (working tree) | **clean** (exit 0) |
| `Notebook_Studio_Phase6_Checksums.sha256` | **9/9 verify**, 0 mismatches, 0 missing |
| App identity after all runs | blob `84342be…` / SHA-256 `7220600B…` / 256,613 bytes / 6,373 CRLF / 6,374 lines |
| `git status --porcelain` | clean before and after this review |

The 4 "timeout"/8 "retry" log matches are ordinary test titles (S4-29 "Pyodide loader timeout and
clean retry"; S5-20 "a failed delivery stays queued and retries once"), all reported `ok`. The 12
"failed" matches are test titles such as "failed Markdown output" and "Save failed", all `ok`; the
run summary is `776 passed`, zero failure markers.

The G4 control was hash-checked before use (241,891 bytes, `7733AD4A…`). It makes S6-21 fail 2/2
(Phase 5 source markers/boot guard absent) and S6-22 fail 2/2 (live identity ≠ frozen `EXPECTED_APP`),
while S6-23/S6-24 read repository docs and stay green — the exact expected 4/4 split, confirming the
static guards are not vacuous.

---

## 3. Patch applicability and byte-exact reconstruction (S7-06)

`docs/remediation/Notebook_Studio_Final.patch` is a real unified diff, not a hand-written
reconstruction: 234,675 bytes, SHA-256 `89E9983BC52B8E9EB2C9AE2D2C16255D146B0FCB4C0C61434E582580D55D5BDF`,
header `index d0dddc0..84342be 100644`, 83 hunks, 0 CRLF, exactly **3,774 added / 612 deleted**
content lines (excluding `+++`/`---`), which matches the recorded diff.

| Reconstruction mode | Independent result |
| --- | --- |
| Baseline bytes → `git apply --whitespace=nowarn` (Windows global `core.autocrlf=true`) | exit 0; **256,613 bytes / 6,373 CRLF / SHA-256 `7220600B…` / blob `84342be…`** |
| Baseline bytes → `git -c core.autocrlf=false apply --whitespace=nowarn` | exit 0; **250,240 bytes / 0 CRLF / SHA-256 `85DB8DF9…` / blob `84342be…`** |

Both modes reconstruct the frozen final blob; the canonical blob/LF hash is line-ending independent
and the audited CRLF hash is the Windows checkout. Reconstruction ran only in temporary directories;
the repository was never modified.

---

## 4. Baseline→final diff review and feature retention (S7-03)

| Measure | Independently verified value |
| --- | --- |
| Files | 1 (`scripts/notebook-studio.html`) |
| Insertions / deletions | **3,774 / 612** |
| Whitespace-insensitive insertions / deletions | **3,693 / 531** |
| Whitespace-only delta | 81 / 81 |
| Git blob before → after | `d0dddc0` → `84342be` |
| External CDN references | 19 in baseline / 19 in final (only the documented DOMPurify 3.5.1 pin bump) |

The whitespace-insensitive delta differs from the raw delta by only 81 lines each, so this is
substantive remediation rather than a wholesale reflow. The added content contains the expected
remediation markers (sandbox `allow-scripts`, `MessageChannel`, `outputModel`, sanitizer
fail-closed, `SCHEMA_VERSION`/`MAX_SUPPORTED_SCHEMA_VERSION` = 1, `JUPYTER_NBFORMAT` 4.4, Studio Bus
dedupe/ack, recovery envelope).

**No lost feature found.** The report's 15-feature inventory was spot-checked in source and tests.
As a stronger independent check I extracted every `function`, `id="…"` and `const` name from the
deleted patch lines and tested whether it survives in the final source: 17 functions (1 not present:
`importNotebookText`, superseded by `parseNotebookDocument` + `applyImportedNotebooks`), 29 ids
(1 not present: `btnBeautifyJson`, re-created dynamically as the structured-output "Format in
Editor" control), and 60 consts (5 not present: `countPill`, `escapedSnippet`, `copyMsg`,
`customConsole`, `renderedView` — all replaced by safer refactors: `createElement` pill, textContent
escaped snippet, one clipboard contract, per-run stdout/stderr sinks, and refactored Markdown view
handling). Each is a refactor retaining the feature, not a removal.

The intentional compatibility changes are present and consistent with the report: JavaScript cells
run in a non-same-origin `allow-scripts` sandbox; HTML previews restore as an explicit placeholder
("HTML preview not restored. Run the cell to preview."); rendered output is transient
(`outputModel`); Markdown fails closed when its sanitizer is unavailable; storage keys
(`np_notebook_state`, `np_notebook_state_recovery`, `np_theme`) and `schemaVersion` 1 are unchanged.

---

## 5. Issue-by-issue dispositions and overclaim review (S7-04)

Parsed independently from the final report's disposition table:

| Check | Result |
| --- | --- |
| Rows present, exactly once | N01–N19 + D001 = 20/20, no duplicates, no missing |
| Valid disposition token | 20/20 (`fixed`, with parenthetical detail allowed) |
| Row-level summary | `fixed 20, disproved 0, standalone deferred 0, failed 0, blocked 0, not run 0` |
| Blocked/not-run/failed counted as passes | no — none is counted as a pass |

N13 is `fixed (Mermaid/MathJax deferred, approved)`, N15 is `fixed (SRI/CSP not adopted;
documented)` and N16 is `fixed (live Actions execution blocked; workflow+local equivalence
verified)`. These are explicit, not hidden: the N13 primary defect (Markdown coverage) and N15
primary defect (dependency/launch honesty) are repaired, while the named sub-scopes are deferrals;
N16's live-Actions sub-check is blocked with environment detail. None is scored as remediation
(AUD-P6-02). N09 (polyglot limits) and N19 (documented app-wide SQL scope) carry documented limits.

**Overclaim review.** The package says "tested scope", makes **no** offline-execution claim, records
SRI/CSP as **not adopted**, keeps WebKit, real OS pickers/permissions, real Pyodide/matplotlib/sql.js
and true CDN-denied operation outside the matrix, carries the live-Actions block and states
Mermaid/MathJax are not implemented. The accessibility evidence is explicitly the tested DOM subset,
not full WCAG/AT. The full matrix was re-run on the frozen candidate, so no earlier passing build is
substituted.

---

## 6. Safe rollback (S7-07)

- The rollback fixture is byte-identical to the immutable baseline: blob `d0dddc01…`, SHA-256
  `259C0A7E…`, 111,401 raw LF bytes, equal to `8321e8c:scripts/notebook-studio.html`.
- The documented procedure replaces only `scripts/notebook-studio.html`; the byte-exact route is the
  fixture copy. It explicitly says **do not clear `localStorage`**, does not delete saved notebooks
  and does not rewrite user files on disk. The baseline and candidate share the `np_notebook_state`
  key and `schemaVersion` 1, so the baseline reads the same saved notebooks.
- I independently reproduced the report's `git checkout` note: `git cat-file --filters` for the
  baseline blob materializes CRLF under the current EOL policy (114,612 bytes / 3,211 CRLF /
  SHA-256 `7E50E310D274064CCC68A8401013251B4F4A88114DA32E98293D245FC5C0B06C`), content-equivalent
  to the byte-exact LF fixture. That matches the QA-P6-01 closure description.
- The rollback spec passed **2/2**. It writes a synthetic workspace with the candidate, opens the
  pristine baseline bytes in the same context, verifies the baseline renders the candidate-written
  notebook and that the stored payload is neither cleared nor rewritten. No routine repository
  procedure clears browser storage (the app's "clear preserved backup" control is an explicit user
  action, not a rollback step).

---

## 7. Gate G6 map and declaration

Gate G6 (`notebook_studio_remediation_plan.md` §9): no unresolved P0 source risks; all required
functional and security gates passed in tested environments; regression tests and audit trace each
fix; all deliverables resolve to their evidence; a blocked required check prevents an unqualified
completion claim.

| Gate G6 element | Independent evidence | Status |
| --- | --- | --- |
| No unresolved P0 source risks | N01–N05 all `fixed`; Phase 2 security/isolation suites pass in the full matrix | pass (tested scope) |
| Required functional/security gates in tested environments | G0–G5 re-run on the frozen candidate; **776/776** on Chromium + Firefox, `file://` + loopback HTTP; G4 control non-vacuous | pass (tested scope) |
| Regression tests and audit trace each fix | 20-row disposition table + evidence index + 23 app specs + Phase 6 guard | pass |
| All deliverables resolve to evidence | report §9, evidence index, **9/9** checksums, patch reconstruction | pass |
| No blocked check claimed as passed | N16 live Actions `blocked` and qualified; WebKit/real services out of matrix | qualified (not a pass) |

**Gate G6: DECLARED** for the shipped app blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c` / SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes / 6,373 CRLF /
6,374 lines, on the committed Chromium + Firefox `file://` + loopback HTTP matrix, the 776-test full
suite, the stability/rollback/list/inline evidence, the G4 negative control, the patch
reconstruction in both line-ending modes, the 9/9 checksums and the Gate G6 map.

The declaration does **not** cover WebKit, real OS picker/permission UX, real
Pyodide/matplotlib/sql.js, true network denial, live GitHub Actions execution, full WCAG/AT
conformance, SRI/CSP adoption or Mermaid/MathJax rendering. Those remain documented limitations and
are not counted as passes.

**Post-decision alignment (required).** Record §7 currently reads `Gate G6 status: NOT DECLARED`
because this decision did not exist at audit-run time. After this decision is committed, the coder
must change only that line to `Gate G6 status: DECLARED`, refresh the record's checksum line in
`Notebook_Studio_Phase6_Checksums.sha256`, and rerun S7-08/S7-05 (and preferably the full matrix).
The 776/776 evidence above was captured on the pre-declaration tree; this decision is the event that
flips S7-08's expected status, not new evidence or an application change (AUD-P6-04).

---

## 8. Findings

### AUD-P6-01 — Committed-range whitespace check still reports pre-existing exceptions (Informational, documentation; actionability: low)

**Evidence.** The required working-tree `git diff --check` is clean (exit 0). The deeper committed
range `git diff 8321e8c..HEAD --check` reports pre-existing whitespace: the plan's first lines
(intentional Markdown hard-break double spaces), the baseline fixture line 1277 (which must remain
byte-exact), and one blank line at EOF in a prior-phase QAQC file. None is introduced by Phase 6:
the only modified path in `2465af0..HEAD` is the cycle log, and the app/plan/fixture/prior records
are unchanged.

**Impact / actionability.** No gate impact; the record's §3.4 statement is accurate for the required
working-tree check. Optional wording clarification only; the baseline fixture must not be
normalized.

### AUD-P6-02 — N13/N15 deferrals and the N16 blocked sub-check are nested inside `fixed` (Informational, carried limitation; actionability: low)

**Evidence.** N13 defers Mermaid/MathJax parity (approved), N15 records SRI/CSP as evaluated and not
adopted (documented, `file://` portability), and N16 records live GitHub Actions execution as blocked
with the workflow and local-equivalence evidence. The table gives one valid disposition per row, the
summary counts them as fixed, and no blocked/not-run item is scored as a pass.

**Impact / actionability.** No overclaim; this review confirms the deferrals/block are not
remediation. The G6 declaration excludes Mermaid/MathJax, SRI/CSP and live Actions execution. Accepts
QA-P6-03/05; no document change required.

### AUD-P6-03 — Gate-status consistency is a content/process control, not authentication (Informational, guard depth; actionability: low)

**Evidence.** S7-08 reads the decision path, requires `/auditor/i` + `/decision/i` and an affirmative
`Gate G6: DECLARED` phrase, and requires the record status to match. In a full temporary repo copy
(never the repository) I confirmed non-vacuity: a non-affirmative decision + `NOT DECLARED` passes;
an affirmative decision + `NOT DECLARED` fails S7-08 2/2; an affirmative decision + `DECLARED` passes
2/2. Any file with those markers could flip the expected status; there is no author, commit or
signature verification.

**Impact / actionability.** The guard enforces the intended bookkeeping (no record-only declaration),
but the real authority is this independently authored decision plus commit history. Same class as
AUD-P5E-01; no action.

### AUD-P6-04 — Record and checksum alignment is required after this affirmative decision (Informational, required process handoff; actionability: required)

**Evidence.** At audit-run time record §7 says `Gate G6 status: NOT DECLARED` and the checksums file
still pins the pre-decision record. Committing this affirmative decision therefore makes S7-08 (2/2,
affirmative ≠ record) and S7-05 (2/2, stale record checksum) red until the coder updates record §7 to
`DECLARED` and refreshes the record's checksum line.

**Impact / actionability.** Expected record-alignment handoff, not a defect or new evidence. Required
before the phase6 guard is green again; the app and all other deliverables are unaffected.

No blocking finding was found.

---

## 9. Guard non-vacuity (targeted mutants)

Mutants ran only in a full temporary clone of the repository (with a junctioned `node_modules`),
never the repository, and the clone was removed afterwards.

| Mutation (temp clone) | Observed |
| --- | --- |
| Corrupt one checksum line | S7-05 **2/2 failed** (16 passed) |
| Change N01 disposition `fixed` → `failed` | S7-04 **2/2 failed** (plus S7-05 2/2 from the report checksum) |
| Alter the app by one byte | S7-01 **2/2 failed** (plus S7-05 2/2 from the app checksum) |
| S7-08: non-affirmative decision + record `NOT DECLARED` | **2/2 passed** |
| S7-08: affirmative decision + record `NOT DECLARED` | **2/2 failed** |
| S7-08: affirmative decision + record `DECLARED` | **2/2 passed** |

The G4 control (a separate non-candidate app) independently fails S6-21/S6-22 2/2 each while S6-23/24
stay green. The guards are non-vacuous and assert real content.

---

## 10. Carried limitations and non-claims

- Tested matrix only: Chromium and Firefox on `file://` and loopback HTTP; WebKit and unknown
  browsers are not tested.
- No full WCAG/AT conformance claim: accessibility is the tested DOM subset (names, roles, keyboard,
  focus, live regions, tested AA contrast, 360/768 layout).
- No security guarantee beyond the tested matrix and synthetic fixtures; sandbox isolation, CSP
  coercion and sanitizer fail-closed are verified for those fixtures only.
- No offline-execution claim: CDN dependencies may be required on first load; a missing CodeMirror is
  detected and reported.
- Real Pyodide/matplotlib/sql.js, real OS pickers/permissions and true CDN-denied operation are
  represented by labelled doubles or fail-closed checks, not live services.
- Live GitHub Actions execution is environment-blocked; the workflow file and equivalent local
  commands are verified.
- SRI and a top-level CSP are documented as not adopted; Mermaid/MathJax rendering is not
  implemented.
- Phase 6 audits the frozen candidate; it does not add runtime behavior or re-open prior phases.

---

## 11. Repository state and deliverable

- HEAD `2c87345…`; app blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`; SHA-256
  `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`; 256,613 bytes / 6,373 CRLF /
  6,374 lines. Plan blob `9941b6ba…` unchanged. Baseline fixture byte-exact. Working tree clean
  before and after this review.
- The only repository change made by this review is this report, committed alone with the message
  `Audit (independent): Phase 6 final decision and Gate G6`.
- No app, test, plan, record, handoff, checksums, evidence index, cycle log, fixture or prior QA/audit
  file was modified by this review; nothing was pushed, merged, reset, cleaned, stashed or switched.
  All temporary reconstructions and mutant clones were removed.

**Phase 6: APPROVE / PASS. Gate G6: DECLARED.**
