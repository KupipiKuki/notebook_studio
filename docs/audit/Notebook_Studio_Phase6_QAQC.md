# Notebook Studio — Phase 6 independent QA/QC report

**Scope:** Phase 6 (frozen candidate, final audit package, Gate G6 candidate) under
`notebook_studio_remediation_plan.md` §9 and Gate G6 and
`docs/remediation/Notebook_Studio_Phase6_Handoff.md`. Reviewed commits `7abbf85` (package),
`b7614a0` (line endings) and `750a16e` (portable reconstruction) on `wp/phase1`, parent
`2465af0` (Gate G5 close). The shipped app was not edited in Phase 6.

Reviewer: independent QA/QC (spawned reviewer; not the Phase 6 coder and not the Phase 6
auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`750a16ebe8c441050a7c24160ce9a90e4db11b23`. The working tree was clean at the start and after
every run; the only repository change made by this review is this report.

**Phase 6 QA/QC verdict: PASS WITH FINDINGS.** The frozen identity, the baseline and plan
anchors, the patch reconstruction in both line-ending modes, all nine checksums, the
issue-by-issue dispositions, the diff confinement, the rollback safety and the Gate G6 map
were independently reproduced. The full committed matrix passed 776/776 on the frozen
candidate, the Phase 6 guard passed 18/18 and 90/90 with `--repeat-each=5`, the rollback spec
passed 2/2, and the G4 negative control failed 4/4 exactly where expected. The findings are
documentation-precision and guard-depth observations, not current application defects or
false passes: one Low (the rollback section's `git checkout` alternative is not
byte-equivalent to the fixture under the new `.gitattributes`) and four Informational
(disposition-summary blocked count, nested deferrals inside `fixed`, the non-affirmative
decision-file branch of S7-08, and the static nature of S7-02/S7-03/S7-05).

**Gate G6 is NOT declared by this report.** Only the independent auditor may declare Gate G6
on independently reproduced evidence. The Phase 6 record correctly reads
`Gate G6 status: NOT DECLARED`, and no `docs/audit/Notebook_Studio_Phase6_Auditor_Decision.md`
exists at review time.

---

## 1. Reviewed submission and confinement

- **Phase 6 commits under review:** `7abbf85` (frozen candidate, final audit package and
  handoff), `b7614a0` (audited line endings pinned in `.gitattributes`), `750a16e` (patch
  reconstruction made line-ending portable).
- **Parent / branch:** parent `2465af0` (Gate G5 close); branch `wp/phase1`; HEAD `750a16e`.
- **File set, `git diff --stat 2465af0..HEAD`:** 9 files, +6,253/-0 — the handoff, the
  implementation record, the final report, the raw patch, the evidence index, the checksums,
  the Phase 6 guard spec, the `.gitattributes` addition and a 6-line cycle-log append. No
  app, plan, prior-phase record, prior QA/audit report or fixture file was changed.
- **App confinement:** `git diff 2465af0..HEAD -- scripts/notebook-studio.html` is empty;
  `git diff 847d743..HEAD -- scripts/notebook-studio.html` is empty. The frozen candidate is
  the Phase 5 final app.
- **Governing documents read, not modified:** the plan §9/§11 and Gate G6; the Phase 6
  handoff; the implementation record; the final report; the evidence index; the checksums;
  `tests/phase6-final-package.spec.js`; `.gitattributes`; and the Phase 5E auditor decision
  for style and carried scope. No app, test, plan, record, prior QA/audit or fixture file was
  modified.

---

## 2. Independent identity and anchors

Derived from git, the working tree and the committed blobs; values match the record, report
and handoff exactly.

| Item | Independently verified value |
| --- | --- |
| HEAD | `750a16ebe8c441050a7c24160ce9a90e4db11b23` |
| App git blob (`HEAD:scripts/notebook-studio.html`) | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| App SHA-256 (CRLF working tree) | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| App bytes / CRLF pairs / logical lines | **256,613 / 6,373 / 6,374** |
| App canonical LF SHA-256 / bytes | `85DB8DF95468AA246934C894A25E2E8907B7A2CD7B22DBF79D8DB276730E1440` / 250,240 |
| Baseline commit / app blob | `8321e8c` / `d0dddc013c760e3047907d3c7948cede9be85a5a` |
| Baseline fixture blob / SHA-256 / bytes | `d0dddc013c760e3047907d3c7948cede9be85a5a` / `259C0A7ED880E90C34E2409696494A83CFD59326E33CEA4CC1914AF9770AD944` / **111,401** |
| Plan blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged; HEAD) |
| Plan LF SHA-256 / CRLF working-tree SHA-256 | `0ADF89542ACF3B9CDE0EEBD7C94542668CFA3CE1C8CD748B4F84DEF442A17B74` / `8A2B466EA9A6815511F3C72E391741650D66F9E28BB004AFD46B4E50351DB822` |
| Phase 5 close app blob (`2465af0`) | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` (identical) |
| G4 control (`%TEMP%\opencode\notebook-studio-g4.html`) | 241,891 bytes; `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` |

The baseline fixture is byte-identical to the immutable baseline blob: both hash to
`d0dddc013c760e3047907d3c7948cede9be85a5a` and both are 111,401 raw LF bytes. (A
PowerShell text-pipe round trip was not used for this check; the committed blob was read in
binary and hashed directly.)

---

## 3. Patch applicability and portability (S7-06)

`docs/remediation/Notebook_Studio_Final.patch` is a real unified diff, not a hand-written
reconstruction:

| Property | Independently verified value |
| --- | --- |
| Size / SHA-256 | 234,675 bytes / `89E9983BC52B8E9EB2C9AE2D2C16255D146B0FCB4C0C61434E582580D55D5BDF` |
| Header | `diff --git a/scripts/notebook-studio.html b/scripts/notebook-studio.html`; `index d0dddc0..84342be 100644` |
| Patch lines / hunks | 5,393 lines / 83 hunks |
| Content lines added / deleted | **3,774 / 612** (excluding `+++`/`---` headers) |
| Line endings | 0 CRLF in the patch |

**Windows/audited-mode reconstruction.** Copied the baseline fixture bytes to
`<temp>/scripts/notebook-studio.html`, ran `git apply --whitespace=nowarn`, exit 0. The result
is 256,613 bytes, 6,373 CRLF, SHA-256 `7220600B…`, Git blob `84342be…`; canonical LF is
250,240 bytes / `85DB8DF9…`.

**Linux/portability simulation.** Repeated from a fresh temp directory with
`git -c core.autocrlf=false apply --whitespace=nowarn`, exit 0. The result is 250,240 bytes,
0 CRLF, SHA-256 `85DB8DF95468AA246934C894A25E2E8907B7A2CD7B22DBF79D8DB276730E1440`, Git
blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`. The portability claim therefore holds in both
directions; the canonical blob/LF hash is line-ending independent, and the audited CRLF SHA is
the Windows checkout hash. No repository file was modified by either reconstruction.

---

## 4. Checksums, placeholders and evidence index (S7-05)

- **Checksums:** all 9 lines of
  `docs/remediation/Notebook_Studio_Phase6_Checksums.sha256` verify byte-for-byte against
  the current files: app, baseline fixture, plan, patch, final report, handoff,
  implementation record, evidence index and Phase 6 guard spec. 9/9 OK, 0 mismatches, 0
  missing paths.
- **Placeholder scan:** no case-sensitive `PENDING`, `TODO`, `TBD`, `FIXME`, `{{…}}` or
  `<PLACEHOLDER>` token in the final report, implementation record, evidence index or
  handoff. The word “placeholder” appears only as ordinary prose (HTML-preview restore
  placeholder; “no pending placeholder”).
- **Evidence index:** maps S7-01…S7-08 and G0–G5 to commands/files. Every referenced Phase
  1–5 spec exists under `tests/`, and the referenced G1/G2/G5 auditor decisions exist under
  `docs/audit/`. The index's 23-app-specs-plus-guard inventory matches the 24 files listed by
  `npx playwright test --list`.

---

## 5. Baseline→final diff review and feature retention (S7-03)

| Measure | Independently verified value |
| --- | --- |
| Files | 1 (`scripts/notebook-studio.html`) |
| Insertions / deletions | **3,774 / 612** |
| Whitespace-insensitive insertions / deletions | **3,693 / 531** |
| Whitespace-only lines | 81 insertions / 81 deletions |
| Patch content lines | exactly 3,774 added / 612 deleted |
| Git blob before → after | `d0dddc0` → `84342be` |

The raw and whitespace-insensitive deltas differ by only 81 lines each, so the change is
substantive remediation rather than a wholesale reflow. The patch's own `+`/`-` counts match
the claimed diff exactly.

**Feature inventory.** The report's 15 retained features were spot-checked in the frozen
source: Markdown rendering/sanitization, Python/Pyodide, sandboxed JavaScript, HTML/CSS
previews, JSON/YAML, SQL/sql.js, multiple tabs, browser persistence/recovery, native file
I/O, variable inspector, plot/long output, Studio Bus, command palette, all five
import/export formats, and the demo/starter notebook. No retained feature was found missing.

The baseline `btnBeautifyJson` id no longer exists, but the JSON “Format in Editor” control is
re-created dynamically in the structured output renderer (`block.type === 'formatted'`,
`btn.textContent = 'Format in Editor'`, `showToast('JSON formatted in editor')`), so the
feature is retained; only the static id was removed. HTML/CSS previews, the JS sandbox, the
JSON/YAML validators, the SQL path and the command palette are all still present.

**Dependencies.** The external-reference set is unchanged at 19 references; the only
difference from the baseline is the documented Phase 2A DOMPurify pin bump
`3.0.9 → 3.5.1` on the same cdnjs path (QA-P2A-05). No new CDN host, framework, worker or
build step was added; the app remains one self-contained HTML file. Storage keys
(`np_notebook_state`, `np_theme`, `np_layout_width`, plus the Phase 1 recovery key) and
`schemaVersion` 1 are consistent with the recorded compatibility contract, and the Studio Bus
schema is v2.

The report's intentional compatibility changes are consistent with the source: JavaScript
cells run in a sandboxed, non-same-origin `allow-scripts` iframe; HTML previews restore as a
placeholder; rendered output is transient; Markdown fails closed when its sanitizer is
unavailable.

---

## 6. Dispositions and overclaim review (S7-04)

Every finding row was parsed independently from the final report's disposition table:

| Check | Result |
| --- | --- |
| Rows present, exactly once | N01–N19 and D001: 20/20, no duplicates, no missing |
| Valid disposition token | 20/20 (`fixed`; parenthetical detail allowed) |
| Summary counts | `20 fixed, 0 disproved, 0 failed, 0 not run` — consistent with the table |
| Blocked/not-run/failed treated as passes | no: none is counted as a pass |

N09, N13, N15, N16 and N19 carry parenthetical qualifications. N13's Mermaid/MathJax parity
and N15's SRI/CSP adoption are explicit approved/documented deferrals inside a `fixed` row;
N16's live GitHub Actions execution is explicitly `blocked` inside a `fixed` row, with the
workflow and local-equivalence evidence stated. No blocked or not-run row is counted as
passed, and the G6 map qualification row repeats that limitation.

**Overclaim review.** The package is appropriately scoped: it says “tested scope”, does not
claim offline execution, records SRI/CSP as not adopted, keeps WebKit, real OS
pickers/permissions, real Pyodide/matplotlib/sql.js and true CDN-denied operation outside the
matrix, and carries the live-Actions block. The full matrix was re-run on the frozen candidate
(§9), so no earlier passing build is substituted.

---

## 7. Rollback safety (S7-07)

- The rollback fixture is byte-exact: blob `d0dddc0…`, SHA-256 `259C0A7E…`, 111,401 LF bytes,
  equal to `8321e8c:scripts/notebook-studio.html`.
- The documented procedure replaces only `scripts/notebook-studio.html`; it does **not** clear
  `localStorage`, does not delete saved notebooks and does not rewrite user files on disk.
- The rollback spec passed 2/2 on the frozen candidate. It writes a synthetic workspace with
  the candidate, opens the pristine baseline bytes in the same context, verifies the baseline
  reads the candidate-written notebook and does not clear or rewrite the stored payload.
- The report correctly warns that rendered output is transient under both versions and may
  need a re-run; that is not data loss of notebook sources.

---

## 8. Gate G6 map and declaration control (S7-08)

The report's G6 map covers all four Gate G6 elements plus the blocked-check qualification:

| Gate G6 element | Map status |
| --- | --- |
| No unresolved P0 source risks | pass (tested scope); N01–N05 fixed |
| Required functional/security gates in tested environments | pass (tested scope); G0–G5 evidence + full matrix |
| Regression tests and audit trace each fix | pass; disposition table + evidence index + specs |
| All deliverables resolve to evidence | pass; §9 table, checksums, evidence index |
| No blocked check claimed as passed | qualified; N16 live Actions blocked, WebKit/real services out |

The implementation record says `Gate G6 status: NOT DECLARED`; the final report says the
same. The independent auditor alone may declare G6. No
`docs/audit/Notebook_Studio_Phase6_Auditor_Decision.md` exists at review time, so the guard's
absence branch (requiring `NOT DECLARED`) is the active one and is correct.

---

## 9. Independently reproduced test evidence

Environment: Windows host, Node `v24.20.0`, Playwright `1.65.1`, Chromium and Firefox
projects on `file://` and loopback HTTP. Commands run from the repository root on HEAD
`750a16e`; no timeout, CDN-noise or environment-blocked result is counted as a pass.

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK** (`inline script 1: OK (208160 chars)`, exit 0) |
| `npx playwright test tests/phase6-final-package.spec.js --reporter=list` | **18/18 passed** (1.9 s; 9 tests × 2 projects) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (6.7 s) |
| `npx playwright test --list` | **776 tests in 24 files** |
| `NB_APP_PATH=<G4 control> npx playwright test tests/phase5-e-static-guards.spec.js --reporter=list` | **4 failed / 4 passed** (730 ms): S6-21 and S6-22 failed 2/2 each; S6-23 and S6-24 passed 2/2 each — the guards are non-vacuous |
| `npx playwright test --workers=2 --reporter=list` | **776/776 passed** (14.4 min), including rollback 2/2 and the Phase 6 guard |
| `npx playwright test tests/phase6-final-package.spec.js --repeat-each=5 --workers=4 --reporter=list` | **90/90 passed** (5.7 s) |
| `git diff --check` | **clean** (exit 0) |
| `git status --porcelain` | clean before this report |

The G4 control was independently checked before use: 241,891 bytes, SHA-256 `7733AD4A…`,
6,047 CRLF / 6,048 lines. Its S6-21 and S6-22 failures are assertion failures on the
non-candidate app (missing `role="tablist"` and mismatched live identity), not timeouts.

---

## 10. Findings

### QA-P6-01 — Rollback step 1's `git checkout` alternative is not byte-equivalent to the fixture (Low)

**Observation.** `.gitattributes` now pins `scripts/notebook-studio.html` to `text eol=crlf`.
Consequently, `git checkout 8321e8c -- scripts/notebook-studio.html` materializes the baseline
blob with CRLF (simulated here with `git cat-file --filters --path=scripts/notebook-studio.html`,
because the repository was not modified): 114,612 bytes, 3,211 CRLF, SHA-256
`7E50E310D274064CCC68A8401013251B4F4A88114DA32E98293D245FC5C0B06C`. The rollback fixture is
the raw LF baseline byte copy: 111,401 bytes, SHA-256
`259C0A7ED880E90C34E2409696494A83CFD59326E33CEA4CC1914AF9770AD944`. Report §8 offers both
`git checkout` and “copy the fixture” as ways to “replace … with the baseline bytes”; the two
paths differ at the byte level (content is equivalent; app behavior is unaffected).

**Impact / actionability.** No impact on rollback safety or notebook/file preservation: both
paths restore baseline behavior, and the fixture copy is byte-exact. **Action:** in the
procedure, identify the fixture copy as the byte-exact option and describe the `git checkout`
option as content-equivalent under the current EOL policy. Non-blocking.

### QA-P6-02 — Disposition summary omits a blocked count (Informational)

**Observation.** The summary reads “20 fixed, 0 disproved, 0 failed, 0 not run” and separately
states that N16 carries a blocked live-Actions sub-check. There is no explicit “0 blocked”
token, although no row-level disposition is `blocked`.

**Impact / actionability.** The prose is explicit and no blocked item is counted as a pass;
this is a readability/completeness nuance. **Action:** optionally add “0 blocked (one fixed row
carries a blocked sub-check)” to the summary. Non-blocking.

### QA-P6-03 — N13 and N15 use nested deferrals inside `fixed` (Informational)

**Observation.** N13 is `fixed (Mermaid/MathJax deferred, approved)` and N15 is
`fixed (SRI/CSP not adopted; documented)`. The handoff taxonomy lists `deferred (approved)` as
a distinct disposition. Here the row-level repair is fixed while the named sub-scope is
deferred; the table gives exactly one disposition per row and the summary counts them as
fixed.

**Impact / actionability.** The deferrals are explicit and not counted as remediated passes,
so there is no overclaim. **Action:** the auditor should treat Mermaid/MathJax parity and
SRI/CSP adoption as not remediated; no document change is required. Non-blocking.

### QA-P6-04 — S7-08 does not constrain the record for a non-affirmative decision file (Informational)

**Observation.** `tests/phase6-final-package.spec.js` requires `NOT DECLARED` when the
decision file is absent and `DECLARED` when the file contains an affirmative
`Gate G6 … DECLARED` phrase. If a decision file existed but were negative or non-affirmative,
the test would not require the record to stay `NOT DECLARED`.

**Impact / actionability.** No current impact: no decision file exists, so the active branch
correctly enforces `NOT DECLARED`. **Action:** optionally harden the guard for the auditor
phase to require record consistency for an explicit negative decision. Non-blocking.

### QA-P6-05 — S7-02/S7-03/S7-05 are static resolvability guards (Informational)

**Observation.** The Phase 6 guard is explicitly static/reconstruction-only; S7-02 checks that
gate evidence is indexed and the record contains the claimed counts, S7-03 checks the report's
diff/feature text, and S7-05 checks checksums and paths. It does not itself execute the
functional/security gates; that evidence is the full committed matrix.

**Impact / actionability.** The spec header discloses this, and the full matrix was rerun
independently (§9), so the behavioral claim is supported. **Action:** none; keep the
distinction between static package guards and behavioral suites explicit. Non-blocking.

---

## 11. Limitations and non-claims

- This review verifies the frozen candidate and the Phase 6 package on the tested matrix:
  Chromium and Firefox on `file://` and loopback HTTP. WebKit and unknown browsers are not
  tested.
- No full WCAG/AT conformance, no offline-execution claim, no security guarantee beyond the
  synthetic-fixture matrix; SRI and a top-level CSP are documented as not adopted; real
  Pyodide/matplotlib/sql.js, real OS pickers/permissions and true CDN-denied operation are
  represented by labelled doubles or fail-closed checks.
- Live GitHub Actions execution remains environment-blocked and is not counted as a pass;
  the workflow file and the equivalent local commands were reviewed.
- Mermaid/MathJax rendering is not implemented.
- This QA report does not re-audit the full 3,774-line application diff line by line; it
  verifies the diff statistics, the patch identity, the feature-level retention, the
  dependency set and the behavioral matrix.
- **This report does not declare Gate G6.** Only the independent auditor may do so.

---

## 12. Verdict

**PASS WITH FINDINGS.** No blocking finding was identified. The frozen identity and anchors
are exact; the patch is a real unified diff and reconstructs the frozen final byte-for-byte in
both audited-CRLF and Linux-LF modes; all nine checksums verify; no unresolved placeholder
token remains; all 20 N/D rows have one valid disposition and the summary is consistent; the
diff is confined to the app and totals 3,774/612 (3,693/531 whitespace-insensitive) with no
lost feature found; the Phase 6 commits touched only Phase 6 additions, the cycle log and
`.gitattributes`; rollback preserves notebooks and disk files without clearing storage; and
the G6 map covers all four Gate G6 elements (P0 risk, gate pass, regression trace, deliverable
resolution) with the live-Actions block carried explicitly. The findings are
documentation-precision and guard-depth observations only.

**Gate G6 status: NOT DECLARED.** This QA/QC report is not an auditor decision. The record's
`NOT DECLARED` status is correct, and the independent auditor alone may declare Gate G6.

---

Review artifact: this file only,
`docs/audit/Notebook_Studio_Phase6_QAQC.md`. No app, test, plan, record, prior QA/audit or
fixture file was modified by this review.

---

## Addendum (2026-12-05): QA-P6-01…05 closure on `8cd477d`

**Remediation reviewed:** HEAD **`8cd477dff89c9ad7d1a8fdb8b070b139c9e7e6fe`** ("Phase 6 QA
remediation: byte-exact rollback route, explicit blocked count, non-affirmative G6 guard"),
parent **`4eff869ee021b69db962256fc34fe4be414d67e8`** (this report). Branch `wp/phase1`; the
working tree was clean before and after every run. The commit touches four files
(`Notebook_Studio_Final_Report.md`, `Notebook_Studio_Phase6_Checksums.sha256`,
`Notebook_Studio_Phase6_Implementation_Record.md` §9 and `tests/phase6-final-package.spec.js`)
and **does not change the shipped app**: blob
`84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256
`7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes / 6,373
CRLF / 6,374 lines. The plan, rollback fixture, app, handoff, evidence index and prior audit
reports are unchanged.

**Final Phase 6 QA/QC verdict after remediation: PASS.** All five findings are closed or
accepted; no open or blocking finding remains. QA-P6-01, QA-P6-02 and QA-P6-04 are verified
closed with independent evidence (including a temp-repo S7-08 mutant); QA-P6-03 and QA-P6-05
are accepted and recorded as non-blocking limitations in record §9. The app is unchanged and no
test was weakened.

**Gate G6 remains NOT DECLARED.**

### A.1 Finding status

| Finding | Severity | Status | Closure evidence |
| --- | --- | --- | --- |
| QA-P6-01 — rollback checkout vs fixture bytes | Low | **CLOSED** | Report §8 now names the fixture copy as the byte-exact route: LF, 111,401 bytes, blob `d0dddc01…`, SHA-256 `259C0A7E…`. It describes `git checkout 8321e8c` as CRLF, 114,612 bytes, SHA-256 `7E50E310…`, behaviorally equivalent. Independently re-derived: fixture 111,401 bytes / 0 CRLF / `259C0A7E…`; simulated checkout 114,612 bytes / 3,211 CRLF / `7E50E310…`. |
| QA-P6-02 — summary blocked count | Informational | **CLOSED** | Report §5 now says “Row-level counts: fixed 20, disproved 0, standalone deferred 0, failed 0, blocked 0, not run 0”, alongside the N16 blocked sub-check. |
| QA-P6-03 — nested deferrals inside `fixed` | Informational | **ACCEPTED (recorded)** | Record §9 records N13/N15 approved deferrals inside a `fixed` row; they are not standalone tokens. Non-blocking. |
| QA-P6-04 — non-affirmative G6 decision branch | Informational | **CLOSED** | Spec S7-08’s else branch now requires `Gate G6 status: NOT DECLARED` when a decision file exists but is non-affirmative. Full temp-repo copy under `%TEMP%`: non-affirmative decision + record `NOT DECLARED` → **18/18 pass**; non-affirmative decision + record `DECLARED` → S7-08 **2/2 fail**; affirmative decision + record `DECLARED` → S7-08 **2/2 pass**. The temp clone and node_modules junction were removed. |
| QA-P6-05 — static resolvability guards | Informational | **ACCEPTED (recorded)** | Record §9 records that S7-02/S7-03/S7-05 are static guards and the behavioral evidence remains the full matrix. Non-blocking. |

### A.2 Independently reproduced evidence

| Command / check | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK** (`inline script 1: OK (208160 chars)`, exit 0) |
| `npx playwright test tests/phase6-final-package.spec.js --reporter=list` | **18/18 passed** (1.9 s) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (6.4 s) |
| `npx playwright test --list` | **776 tests in 24 files** |
| `NB_APP_PATH=<G4 control> npx playwright test tests/phase5-e-static-guards.spec.js --reporter=list` | **4 failed / 4 passed** (718 ms): S6-21/S6-22 failed 2/2; S6-23/S6-24 passed 2/2 |
| `npx playwright test --workers=2 --reporter=list` | **776/776 passed** (12.7 min), including rollback 2/2 and the Phase 6 guard |
| `git diff --check` | **clean** (exit 0) |
| `Notebook_Studio_Phase6_Checksums.sha256` | **9/9 verify** (0 mismatches, 0 missing) |
| App identity | blob `84342be…` / SHA-256 `7220600B…` / 256,613 bytes / 6,373 CRLF / 6,374 lines |
| `git diff 2465af0..HEAD` confinement | Phase 6 additions (including this QA report), the cycle log and `.gitattributes`; no app diff, no plan, no prior-phase record, no prior QA/audit and no fixture change |

No timeout, CDN-noise or environment-blocked result was counted as a pass.

### A.3 Attestation

- The remediation commit `8cd477d` changes only the Phase 6 final report, checksums, record §9
  and the S7-08 guard; the app, plan, rollback fixture and prior records/reports are unchanged.
- The S7-08 mutant ran in a full temp repo copy under `%TEMP%` (with a junctioned
  `node_modules`), never the repository; the junction and temp copy were removed.
- No test was weakened, skipped, deleted or relaxed; the only test change is the added
  non-affirmative `else` assertion.
- This review adds only this addendum; the working tree was clean before it.
- **Gate G6 is not declared by this report.** Only the independent auditor may declare Gate G6.
