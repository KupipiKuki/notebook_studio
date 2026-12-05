# Notebook Studio - Phase 5 P5-E independent QA/QC report

**Scope:** P5-E final batch (S6-21..S6-24): the new `tests/phase5-e-static-guards.spec.js`, the P5-E section 5 of `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md`, the P5-E cycle-log entries, and the trust-model sections 7/8 as the documentation the guards pin. The shipped app is unchanged from the P5-D final build.

Reviewer: independent QA/QC (spawned reviewer; not the P5-E coder and not the Phase 5 auditor). Date: 2026-12-05. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD **`04b5c13e8e0b292e596f1f89788d67835b34b9a7`** ("P5-E: S6-21 app-path control and G4 negative-control evidence") on top of `accc6896d320139ab91ea02091c5fed88e575d84` (P5-E coder batch), itself on `78fea27894a1d35746ffec60a710e0280519f150` (P5-D auditor amendment). The working tree was clean at the start and after every run; the only repository change made by this review is this report.

**P5-E QA/QC verdict: PASS WITH FINDINGS.** All four required rows pass, the G4 control and the targeted S6-21 mutants fail exactly as claimed, every submitted evidence count reproduced here is accurate, the app is byte-identical to the P5-D final build, and the guards are non-vacuous for the tested mutations. The findings are guard-depth and documentation-accuracy issues, not current application defects or false passes: one Low (the Gate G5 status flip is a file-existence/marker check with no authorship proof and a narrow marker vocabulary) and five Informational (self-referential live-vs-record identity, over-broad "freezes" wording for source markers, token-only S6-24 evidence checks, literal/label-only S6-23 hygiene checks, and a docs-mutant limitation). No Gate G5 declaration is made.

**Gate G5 is NOT declared by this report.** Only the independent auditor may declare G5 on independently reproduced evidence.

---

## 1. Reviewed submission and scope

- **Commits under review:** `accc689` (S6-21/S6-22/S6-23/S6-24 spec, record section 5 and cycle log) and `04b5c13` (S6-21 `NB_APP_PATH` control and the G4 negative-control evidence line).
- **Commit file set (2 commits, 3 files, +365/-2):**
  - `tests/phase5-e-static-guards.spec.js` (new, 280 lines).
  - `docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md` (+77 lines, section 5).
  - `docs/remediation/Notebook_Studio_Cycle_Log.md` (+8 lines, two P5-E entries).
- **No app / plan / workflow / audit change:** `git diff --stat 78fea27..04b5c13` shows only the three files above; the app, plan, workflow and `docs/audit` diffs are empty. The app blob remains `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`.
- **Scope reviewed:** S6-21 source guards; S6-22 docs/live-identity/G5 map; S6-23 Phase 5 spec hygiene and row coverage; S6-24 final-package evidence; the record section 5 claims; the trust-model section 7/8 pins; and the control-hardening commit.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md` section 8 and Gate G5; `docs/remediation/Notebook_Studio_Phase5_Handoff.md` sections 9, 10 and 13; implementation record sections 1, 4 and 5; trust model sections 7 and 8; `tests/helpers.js`; `docs/audit/Notebook_Studio_Phase5D_QAQC.md` and the Phase 4F QA report for style. None was modified by this review.

---

## 2. Identity, confinement and byte-exact controls

Independently derived from git, the working tree and the committed blobs before and after every run:

| Item | Value |
| --- | --- |
| HEAD | `04b5c13e8e0b292e596f1f89788d67835b34b9a7` |
| Parent | `accc6896d320139ab91ea02091c5fed88e575d84` |
| Branch | `wp/phase1` |
| App git blob | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| App SHA-256 (CRLF working tree) | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| App bytes | **256,613** |
| CRLF pairs / logical lines | **6,373 / 6,374** |
| Plan git blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |
| Plan LF SHA-256 | `0ADF89542ACF3B9CDE0EEBD7C94542668CFA3CE1C8CD748B4F84DEF442A17B74` |
| Plan CRLF working-tree SHA-256 / bytes | `8A2B466EA9A6815511F3C72E391741650D66F9E28BB004AFD46B4E50351DB822` / 36,116 |
| P5-E spec blob | `e4927581480b790044148f68d3a1835499cc790f` (working tree matches HEAD) |
| Workflow | unchanged (not in either commit) |

**Diff confinement.** The two commits touch only the spec, the implementation record and the cycle log; `git diff --stat 78fea27..04b5c13` reports +365/-2 across those three files. The app diff, plan diff, workflow diff and `docs/audit` diff are all empty. No storage key, `schemaVersion`, Studio Bus constant, output-persistence rule, editor lifecycle, dependency, CDN or permission changed (the app did not change at all).

**Byte-exact controls verified independently from the committed blobs.** Each blob was read with `git cat-file blob`, LF-to-CRLF expanded, and hashed; the results match the record's control table exactly:

| Control | Blob | CRLF bytes | SHA-256 |
| --- | --- | ---: | --- |
| G4 (Phase 4 final) | `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` | 241,891 | `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` |
| P5-A final | `5ad13720832330c68b487f99c0192e77b4364bdf` | 254,087 | `AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246` |
| P5-C final / live | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` | 256,613 | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |

The G4 temp copy at `%TEMP%\opencode\notebook-studio-g4.html` was independently checked before use: 241,891 bytes, SHA-256 `7733AD4A…`, 6,047 CRLF, 6,048 lines. It is the byte-exact G4 build, not another temp file.

---

## 3. Method and independently reproduced evidence

Environment: Windows host, Node `v24.20.0`, Playwright `1.65.1`, Chromium and Firefox projects from `playwright.config.js`. Commands were run from the repository root. The full-matrix run was the only long suite in progress; its result is reported in section 6. No result below is a timeout or CDN-noise result counted as a pass.

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: inline script 208,160 chars** (exit 0) |
| `npx playwright test tests/phase5-e-static-guards.spec.js --reporter=list` | **8/8 passed** (722 ms) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (11.8 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (865 ms) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (6.0 s) |
| G4 control (`NB_APP_PATH` = G4 copy) | **4 failed / 4 passed** (838 ms): S6-21 chromium+firefox failed, S6-22 chromium+firefox failed; S6-23 and S6-24 passed 2/2 each |
| `npx playwright test tests/phase5-e-static-guards.spec.js --repeat-each=5 --workers=4` | **40/40 passed** (5.1 s) |
| `npx playwright test --workers=2` (full matrix) | **758/758 passed** (13.1 min), including rollback 2/2 |
| `npx playwright test --list` | **758 tests in 23 files** |
| `node --check tests/phase5-e-static-guards.spec.js` | **OK** (exit 0) |
| `git diff --check` | **clean** (exit 0) |
| `git hash-object scripts/notebook-studio.html` | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| App SHA-256 / bytes / CRLF / lines | `7220600B…` / 256,613 / 6,373 / 6,374 |
| Working tree after all runs | clean (`git status --porcelain` empty, before this report) |

**S6-21 falsification mutants (temp app copies, never the repository app; removed after use):**

| Mutation | Independent result |
| --- | --- |
| `role="tablist"` -> `role="tablistX"` | S6-21 failed **2/2** |
| boot guard `if (typeof window.CodeMirror === 'undefined')` -> `if (false)` | S6-21 failed **2/2** |
| `const SCHEMA_VERSION = 1;` -> `const SCHEMA_VERSION = 2;` | S6-21 failed **2/2** |

The three mutants were applied to `%TEMP%\opencode\nb-mutant-*.html` copies and run with `NB_APP_PATH`; the repository app was never edited. Each run's failure was an assertion failure, not a timeout.

---

## 4. Test-strength analysis by row

### S6-21 - Phase 5 source invariants

**What is genuinely exercised.** The spec reads the app bytes from `NB_APP_PATH` when set (default: `scripts/notebook-studio.html`) and asserts a representative source contract: tablist/tab roles, `aria-selected`, `aria-activedescendant`, `aria-modal`, `aria-live`, `aria-hidden`, drawer `inert` set/remove, the palette open/close functions and opener variable, tab ArrowLeft/ArrowRight keys, the 900/600 px media queries, the CodeMirror boot guard and panel text, and the CI workflow's syntax step, unfiltered full-suite step and artifact upload. It also pins the storage-key literals, `SCHEMA_VERSION = 1` / `MAX_SUPPORTED_SCHEMA_VERSION = 1`, the selected Phase 1-4 format/Bus/run-gate/disposal/queue/SQL/timeout markers, the absence of `outputModel:` in the document builder, no `window.__nb*` hooks, no `.skip(`/`.only(` and no `mermaid|mathjax|katex` in the app.

**What is sound.** Every marker occurs in live markup or code, not only in a comment or an unused string. I checked the occurrence contexts: `role="tablist"` at line 1412, `tab.setAttribute('role', 'tab')` at 2940, the palette functions at 6211/6232 with `paletteOpener` at 6145/6220/6240, the tab arrow keys at 2959, the media queries at 1304/1324, and the boot guard at 1559. The `NB_APP_PATH` control is meaningful: the byte-exact G4 app fails S6-21 2/2, and each of the three targeted mutations fails 2/2, so this is not a vacuous "file exists" check.

**Depth limits.** Several markers are generic and multi-occurrence (`aria-selected`, `aria-live="polite"`, `aria-hidden="true"`, `setAttribute('inert', '')`), so removing one control's marker can still leave the guard green; the runtime rows S6-02/S6-03/S6-04/S6-05 and S6-15 cover the behavior. The "no output persistence" check slices 1,000 characters after `buildNotebookDocument` (the function itself is ~744 characters), so it covers the current builder but not a later-added field elsewhere; the Phase 4 format rows cover the persisted shape. The schema pin is the constant, not the persisted `schemaVersion: SCHEMA_VERSION` usage; Phase 1 persistence and rollback rows assert the saved envelope's `schemaVersion: 1`. The record's "tab roving model" wording is broader than the marker set (no `tabIndex` marker); the roving behavior is tested by S6-02.

### S6-22 - docs, live identity, plan and the G5 map

**What is genuinely exercised.** The spec computes the live app's git blob, SHA-256, comma-formatted bytes, CRLF count and line count, then requires all five values inside the record's `### 5.4 Final package identity` table. It requires the five batch headings (`## 1. Batch P5-A` .. `## 5. Batch P5-E`) and every row label `S6-01` .. `S6-24`. It pins the plan's line-ending-independent git blob and LF SHA-256. It requires trust-model section 7 and section 8 headings, the six dependency versions, the accessibility/integrity markers (`No full WCAG`, `WebKit`, `SRI`, `CSP`, `evaluated but not adopted`, `no offline-execution claim`, `**not implemented**`). The Gate G5 status is compared to the presence and affirmation of `docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md`.

**What is sound.** The live identity is genuinely live: the G4 control fails S6-22 2/2 on identity, and the record table contains the current blob/SHA/bytes/CRLF/lines. The plan blob and SHA reproduced independently. All trust/dependency markers are present in the current trust model. The status logic cannot be flipped by the record alone: with no affirmative decision file, the record must say `NOT DECLARED`, and a bare `Gate G5: DECLARED` line in the record is rejected.

**Depth limits.** (a) The identity check is live-vs-record, not record-vs-frozen-constant: a coordinated app edit plus record update would pass S6-22; the "app unchanged" guarantee rests on the empty app diff reviewed here, not on a hard-coded expected blob. (b) The five-batch check is heading presence; per-batch identity/evidence rows in record section 1.4 are not pinned. (c) The G5 logic has no authorship/provenance check, and its affirmative vocabulary is `Gate G5: DECLARED`; a decision worded `Gate G5 is DECLARED.` (the Phase 3F precedent, AUD-P3F-01) is not recognized and would leave a stale `NOT DECLARED` record passing. This is QA-P5E-01/02.

### S6-23 - Phase 5 spec hygiene and row coverage

**What is genuinely exercised.** It enumerates every `tests/phase5-*.spec.js` (five current files), requires no `.skip(`, `.only(`, `test.fixme` or `waitForTimeout(` literal, and requires every `S6-01` .. `S6-24` label across the five specs. The literals are built by concatenation so the guard does not reject itself.

**What is sound.** All five Phase 5 specs are in the `--list` output and all 24 rows have real `test('S6-XX: ...')` titles (P5-A 8, P5-B 7, P5-C 3, P5-D 3, P5-E 4, plus S6-01b). No Phase 5 spec calls the helper functions that contain fixed sleeps (`switchToTab`, `runPaletteCommand`, `waitForTimeoutMs`), so the indirection path is not used today. No spec is skipped through the config: `playwright.config.js` has no `grep`, and all five specs appear in `--list`.

**Depth limits.** Row coverage is a substring presence check; a comment containing `S6-05` would count without exercising it (QA-P5E-05). The skip/sleep scan is literal, case-sensitive and non-recursive; `test['skip']`, spaced `waitForTimeout (`, or a nested `tests/sub/phase5-*.spec.js` would evade (none exists today). A comment containing a banned literal would be a false rejection, not a false negative.

### S6-24 - final-package evidence

**What is genuinely exercised.** It slices `### 5.5 Final package evidence` .. `### 5.6` and requires lowercase markers for full matrix, stability, rollback, `--list`, inline syntax, `git diff --check`, byte-exact and identity; no uppercase `PENDING`; and the exact G4/P5-A/P5-C blob, SHA-256 and byte strings.

**What is sound.** The section contains every required item, the control identities match the committed blobs (section 2), and the section has no `PENDING`. The G4 control line added in `04b5c13` is present and is accurate.

**Depth limits.** The check is token-presence, not value-presence: a wrong count (`1/1`) or a different duration would still pass (QA-P5E-04). The `PENDING` scan is scoped to section 5.5 and case-sensitive; a `pending` elsewhere would not be caught (and the historical `[DIFF CHECK PENDING]` quote in section 1.8 is clearly labelled as replaced).

---

## 5. Findings

### QA-P5E-01 - Low - The Gate G5 status flip is an unauthenticated file-existence/marker check with a narrow vocabulary

- **Evidence:** `tests/phase5-e-static-guards.spec.js:186-201` sets `declared` only from the existence of `docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md` and the regex `/\bGate\s+G5\s*:\s*DECLARED\b/i`, with `/\bGate\s+G5\s*:\s*NOT\s+DECLARED\b/i` as the only negative. There is no author, commit, parent or decision-content check. A coder/QA could place that file with the marker and the record would be accepted as `DECLARED`; conversely, a decision worded `Gate G5 is DECLARED.` (as in the Phase 3F auditor decision's own AUD-P3F-01 note) is not recognized, so a stale `NOT DECLARED` record stays green.
- **Impact:** the guard enforces the intended default (NOT DECLARED without a decision file) and rejects a record-only claim, but it is a documentation consistency check, not a proof that the independent auditor made the decision. The actual gate remains the auditor's reviewed decision and the commit history.
- **Recommendation:** keep the guard, and treat the decision file's author/commit provenance as a review-time control; optionally pin a unique auditor-authored decision line/commit and accept the established `Gate G5: DECLARED` form only (or also accept the exact natural-language form the auditor uses). No test change is required for this batch.

### QA-P5E-02 - Informational - S6-22's live identity is self-referential to the record and the five-batch check is heading-only

- **Evidence:** S6-22 compares `appIdentity()` to the record's own `### 5.4` table (lines 167-171), and its batch check is the five `## N. Batch P5-X` headings (lines 174-179); it does not pin a frozen expected blob or the per-batch identities in record section 1.4. The G4 control proves a *stale* record fails, not that an app edit plus a record edit would fail.
- **Impact:** an accidental app change that also updated the record identity would pass S6-22; the current "app unchanged" claim is correctly supported by the empty `78fea27..04b5c13` app diff, but not by the static guard alone.
- **Recommendation:** add a frozen `EXPECTED_APP_BLOB`/SHA constant (as Phase 4 S5-29 did for history) or assert the per-batch identities; keep the independent diff check.

### QA-P5E-03 - Informational - S6-21's "freezes" wording is broader than the marker set

- **Evidence:** record section 5.3 says S6-21 "freezes" the "tablist/tab roving model, palette focus trap/restore, drawer semantics". The spec asserts `role="tablist"`, the tab role, `aria-selected`, the palette open/close functions and `paletteOpener`, and drawer `inert`/`aria-hidden`; it does not assert `tab.tabIndex` (roving), the palette Tab-trap branch, or drawer `aria-expanded`/region/close-button names. The runtime rows S6-02/S6-03/S6-04 do test those behaviors; the cycle log's "markers" wording is accurate.
- **Impact:** documentation accuracy only; the batch's behavioral coverage is not missing, but a reader could over-read S6-21 as a behavioral freeze.
- **Recommendation:** phrase S6-21 as representative source markers and point to S6-02/S6-03/S6-04 for the behaviors (the record's section 5.8 row already does this).

### QA-P5E-04 - Informational - S6-24 checks evidence tokens, not the recorded values

- **Evidence:** S6-24 (lines 264-270) requires the words `full matrix`, `stability`, `rollback`, `--list`, `inline syntax`, `git diff --check`, `byte-exact`, `identity` and forbids uppercase `PENDING` in section 5.5; it does not pin `758/758`, `40/40`, `2/2`, `208,160` or the duration. The control-identity strings are pinned exactly.
- **Impact:** a wrong count in section 5.5 would pass the guard; the independent reproduction in section 3 is the actual check.
- **Recommendation:** optionally pin the current counts and the `--list` file count as constants; make the `PENDING` scan case-insensitive and, if desired, scoped to the whole record except historical quotations.

### QA-P5E-05 - Informational - S6-23's row coverage and skip scan are literal

- **Evidence:** coverage is `all.toContain('S6-XX')` over concatenated spec sources (lines 251-256), so a comment alone would satisfy a row; the skip/sleep scan is `toContain` on built literals and non-recursive (`readdirSync(testsDir)`).
- **Impact:** no current false pass: every row has a real test title, all five specs are listed, no Phase 5 spec uses the sleeping helpers, and no nested Phase 5 spec exists. The gap is a future-regression risk.
- **Recommendation:** derive row coverage from real test titles (or the Playwright list) and recurse the tests directory; keep the literal scan as a secondary check.

### QA-P5E-06 - Informational - The docs half of S6-22 has no mutation control

- **Evidence:** unlike the app, the record/trust/plan paths are fixed under `repo/docs` and `repo/`. A mutant to section 5.4, section 7/8 or the plan would require writing tracked documentation; this review did not do so, per the read-only constraint. The G4 control exercises only the app-source/identity half of S6-21/S6-22.
- **Impact:** the marker logic is assessed by inspection and by the live-document checks, not by a docs mutant. No current marker is missing.
- **Recommendation:** for a future phase, add an optional `NB_DOCS_PATH`-style override or a temp-copy harness if docs mutants are required; otherwise record this as an accepted limitation.

---

## 6. Evidence-honesty assessment

The submitted counts that this review reproduced are accurate:

- P5-E **8/8** (722 ms); P5-D **12/12** (11.8 s); Phase 4F **6/6** (865 ms); rollback **2/2** (6.0 s); G4 control **4 failed / 4 passed** with exactly S6-21 2/2 and S6-22 2/2 failing; stability `--repeat-each=5` **40/40** (5.1 s; the cycle log's 5.3 s is normal variance).
- The optional full matrix: **758/758 passed** at `--workers=2` (13.1 min), including rollback 2/2. This matches the coder's 758/758 at 14.2 min; the shorter duration is normal variance. No timeout or CDN-noise result occurred, and none is counted as a pass.
- `--list` **758 tests in 23 files**; inline syntax **208,160 chars**; spec parse and `git diff --check` clean.
- App identity **blob `84342be6…` / SHA-256 `7220600B…` / 256,613 bytes / 6,373 CRLF / 6,374 lines**; the app is byte-identical to the P5-D final build. The plan blob/SHA and the G4/P5-A/P5-C control identities are byte-exact from the committed blobs, not merely copied from the record.
- The coder's statement that the G4 control makes S6-21/S6-22 fail 2/2 while S6-23/S6-24 stay green is **honest and exactly reproduced**. The "4/4" shorthand is clarified as 4 failed / 4 passed in the record.
- No screenshot, source hash, patch statistic or test status is fabricated. No app or test behavior was modified by this review.

No timeout or CDN-noise result is counted as a pass.

---

## 7. Residual risks and limitations

- **Static guards are representative, not behavioral.** S6-21 pins markers; the actual ARIA/focus/tab/palette/drawer/live/boot behavior is covered by the P5-A..P5-D runtime rows. The G5 bundle therefore rests on all five batches, not S6-21 alone.
- **The G5 status is a documentation guard.** It can be satisfied by a file placed at the auditor-decision path; the independent auditor's decision and commit provenance remain the real gate (QA-P5E-01).
- **No docs mutant was run.** The docs/plan/trust assertions were assessed by inspection and the live-document checks; a mutant would require tracked-doc writes (QA-P5E-06).
- **Browser/origin scope.** Chromium + Firefox on `file://` and loopback HTTP; WebKit, real OS pickers, real Pyodide/matplotlib/sql.js and true CDN-denied operation remain outside the matrix. No accessibility-conformance, offline-execution, SRI/CSP or Mermaid/MathJax claim is made.
- **Record/trust headers are frozen at their initial wording.** The record status line still says "P5-A implemented; independent QA/QC and auditor decision pending" and the trust-model header describes the Phase 3 baseline; section 5.6 and sections 7/8 carry the current Phase 5 state. This follows the append-only cumulative-document convention and is not a G5 claim.
- **No current application defect is claimed.** The findings are guard-depth and documentation-accuracy issues.

---

## 8. Gate G5 status

**Gate G5: NOT DECLARED.** This report reviews only P5-E. The implementation record and cycle log correctly leave G5 to the independent auditor; the S6-22 status logic currently requires `NOT DECLARED` because no `Notebook_Studio_Phase5E_Auditor_Decision.md` exists. The auditor decides G5 on independently reproduced evidence; nothing in this report declares it.

---

## 9. Verdict and attestation

**P5-E QA/QC verdict: PASS WITH FINDINGS.** All required rows, controls, mutants and package checks are green; every submitted evidence count reproduced here is accurate; the guards are non-vacuous for the tested mutations; the app is byte-identical to P5-D. The findings are guard-depth/documentation issues (QA-P5E-01 Low; QA-P5E-02..06 Informational), not current application defects, false passes or a false Gate G5 claim.

Attestation:

- App blob `84342be6…`, SHA-256 `7220600B…`, 256,613 bytes, 6,373 CRLF, 6,374 lines; no app diff in the two reviewed commits.
- P5-E **8/8**; P5-D **12/12**; Phase 4F **6/6**; rollback **2/2**; G4 control **4 failed / 4 passed**; stability **40/40**; full matrix **758/758** at `--workers=2` (13.1 min); `--list` **758 tests in 23 files**; inline syntax **208,160 chars**; spec parse and `git diff --check` clean.
- S6-21 mutants (tablist marker, boot guard, schema version) each failed 2/2 on temp copies; the temp files were removed. S6-22 was assessed by inspection plus the G4 app-identity control; no tracked doc was edited for a docs mutant.
- No application, test, workflow, plan, record, trust-model or prior audit file was modified by this review. Every temporary mutant is outside the repository and removed; the working tree is clean.
- I did not weaken, skip, delete or relax any test. No test was added or changed by this review; the only repository change is this report.
- Gate G5 is not declared by this report.

---

## Addendum (2026-12-05): QA-P5E-01..06 closure on `36f9ff5`

**Remediation reviewed:** HEAD **`36f9ff5b470bf367c08a61da0004d0bdb300c7f4`** ("P5-E QA remediation: frozen identity, G5 provenance phrase and pinned evidence values"), parent **`1e0228de0d067cd28b11a734c89359a8a1b19f65`** (this report). Branch `wp/phase1`; the working tree was clean before and after every run. The commit touches three files (`tests/phase5-e-static-guards.spec.js`, implementation record §5.3/§5.5/§5.9, cycle log) and **does not change the shipped app**: blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256 `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes / 6,373 CRLF / 6,374 lines. The plan (`9941b6ba…` / `0ADF8954…`), workflow, trust model and prior audit reports are unchanged.

**Final P5-E QA/QC verdict after remediation: PASS WITH FINDINGS.** All six original findings are closed as scoped; no blocking finding remains. The residual notes are: QA-P5E-01's provenance is content-only (the coder documents it as an audit-process control, not authentication) and its negative veto treats a decision that also contains a historical `Gate G5: NOT DECLARED` as not declared; QA-P5E-04 pins the value tokens but `2/2` is not uniquely associated with the rollback line (removing only that occurrence still passes); QA-P5E-05/06 are accepted limitations recorded in §5.9 (`§5.7` itself was not expanded). The app is unchanged and no test was weakened.

**Gate G5 remains NOT DECLARED.**

### A.1 Finding status

| Finding | Severity | Status | Closure evidence |
| --- | --- | --- | --- |
| QA-P5E-01 — unauthenticated G5 flip / narrow phrase | Low | **CLOSED as scoped** | S6-22 now accepts `Gate G5: DECLARED` and `Gate G5 is DECLARED`, requires `/auditor/i` + `/decision/i` in the decision file, and still requires `NOT DECLARED` absent an affirmative decision. Temp-repo mutants: fake provenance doc + record `DECLARED` → **2/2 pass** (content-only residual); `Gate G5 is DECLARED` + record `DECLARED` → **2/2 pass**; bare `Gate G5: DECLARED` without provenance → **2/2 fail** (`/auditor/i`); affirmative doc + record `NOT DECLARED` → **2/2 fail**; record `DECLARED` + no decision → **2/2 fail**; a decision containing both a historical `Gate G5: NOT DECLARED` and a final `Gate G5: DECLARED` → **2/2 fail** (residual negative veto). The coder's §5.9 row correctly scopes this as an audit-process control, not authentication. |
| QA-P5E-02 — live-vs-record identity | Informational | **CLOSED** | `EXPECTED_APP` freezes the final blob/SHA-256/bytes/CRLF/lines; S6-22 asserts `live` equals it before the record table. The G4 control fails S6-22 2/2 (reproduced). A temp app one byte larger with record §5.4 updated to the new identity still fails 2/2 at `expect(live).toEqual(EXPECTED_APP)`. |
| QA-P5E-03 — “freezes” overstatement | Informational | **CLOSED** | Record §5.3 now says representative source markers and assigns runtime behavior to S6-02/S6-03/S6-04. |
| QA-P5E-04 — evidence values not pinned | Informational | **CLOSED (residual)** | S6-24 requires `758/758`, `40/40`, `2/2`, `208,160` in §5.5 and scans `/pending/i`. Temp-repo mutants: remove `40/40` → **2/2 fail**; add `Pending` → **2/2 fail**. Residual: `2/2` also occurs in the G4-control line, so removing only the rollback `2/2` still passes **2/2**; the token is pinned, the association is not. |
| QA-P5E-05 — substring row coverage / literal scan | Informational | **CLOSED as scoped** | Accepted limitation; §5.9 records it. All 24 rows still have real test titles; no Phase 5 spec uses the sleeping helpers; no nested Phase 5 spec. |
| QA-P5E-06 — docs half has no mutation control | Informational | **CLOSED as scoped** | Accepted limitation; §5.9 records it. The app half is exercised by the G4/`EXPECTED_APP` controls. Note: §5.7 “Limitations and non-claims” was not expanded; the acceptance is in §5.9. |

### A.2 Independently reproduced evidence

| Command | Independent result |
| --- | --- |
| `node tests/check-inline-syntax.mjs` | **OK: 208,160 chars** (exit 0) |
| `npx playwright test tests/phase5-e-static-guards.spec.js --reporter=list` | **8/8 passed** (730 ms) |
| `npx playwright test tests/phase5-d-inventory-permissions.spec.js --reporter=list` | **12/12 passed** (11.0 s) |
| `npx playwright test tests/phase4-f-static-guards.spec.js --reporter=list` | **6/6 passed** (664 ms) |
| `npx playwright test tests/phase1-rollback.spec.js --reporter=list` | **2/2 passed** (4.8 s) |
| G4 control via `NB_APP_PATH` | **4 failed / 4 passed** (791 ms): S6-21 2/2 and S6-22 2/2 failed; S6-23/S6-24 passed 2/2 each |
| Stability `--repeat-each=5 --workers=4` | **40/40 passed** (4.8 s) |
| Full matrix `npx playwright test --workers=2` | **758/758 passed** (13.2 min), including rollback 2/2; no timeout or CDN-noise result |
| `npx playwright test --list` | **758 tests in 23 files** |
| `node --check` spec / `git diff --check` | clean (exit 0) |
| App identity | blob `84342be6…` / SHA-256 `7220600B…` / 256,613 bytes / 6,373 CRLF / 6,374 lines |
| Working tree | clean before this addendum |

### A.3 Attestation

- No application, test, workflow, plan, record, trust-model or prior audit file was modified by this review; the only repository change is this addendum.
- The temp-repo mutants live under `%TEMP%\opencode\p5e-closure-repo` (outside the repository) and were removed; the repository app and record were never edited for a mutant.
- I did not weaken, skip, delete or relax any test. No test was added or changed by this review.
- Gate G5 is not declared by this report.
