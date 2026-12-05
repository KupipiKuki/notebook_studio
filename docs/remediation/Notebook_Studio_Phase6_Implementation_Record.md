# Notebook Studio — Phase 6 implementation record (frozen candidate, audit and handoff)

Status: **Phase 6 complete; the independent auditor has declared Gate G6** for the tested scope
(`docs/audit/Notebook_Studio_Phase6_Auditor_Decision.md`, commit `a08b38a`). This record is
append-only per batch. Binding specification:
`docs/remediation/Notebook_Studio_Phase6_Handoff.md`. Final report:
`docs/remediation/Notebook_Studio_Final_Report.md`.

Baseline: `8321e8c` (Phase 1 start). Phase 5 close: `2465af0` (Gate G5 declared by the independent
auditor, `8666807`). This record does not modify the plan, the rollback fixture, prior-phase records,
or any QA/audit report.

## 1. Batch P6 — frozen candidate and final package (S7-01…S7-08)

Single batch, documentation and test-only. The shipped app is not edited.

| Row | Scope | Evidence |
| --- | --- | --- |
| S7-01 | Frozen candidate and anchors | §2 identity table; guard S7-01 |
| S7-02 | Gate re-run G0–G5 on the frozen candidate | §3 commands/results; evidence index |
| S7-03 | Baseline→final diff review and feature inventory | §4; report §4 |
| S7-04 | Issue-by-issue dispositions | §5; report §5 |
| S7-05 | Deliverables, checksums, evidence index | §6; checksums file |
| S7-06 | Patch applicability and byte-exact reconstruction | §3.6; guard S7-06 |
| S7-07 | Safe rollback | report §8; rollback spec 2/2 |
| S7-08 | Gate G6 map and declaration control | §7; guard S7-08 |

## 2. Frozen candidate and anchors

| Item | Value |
| --- | --- |
| Frozen final blob | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| Frozen final SHA-256 | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| Frozen final size | 256,613 bytes / 6,373 CRLF / 6,374 lines |
| Baseline commit | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Baseline blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` |
| Baseline LF SHA-256 | `259C0A7ED880E90C34E2409696494A83CFD59326E33CEA4CC1914AF9770AD944` |
| Baseline size | 111,401 bytes |
| Rollback fixture | `tests/fixtures/rollback-baseline.html` — identical blob/SHA/size |
| Pinned plan blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` |
| App change since P5 close | none (`git diff 847d743..HEAD -- scripts/notebook-studio.html` empty) |

## 3. Evidence on the frozen candidate

All counts are Chromium + Firefox on `file://` and loopback HTTP unless stated. No timeout or
CDN/environment-noise failure is counted as a pass.

### 3.1 Static and package guards

- `node tests/check-inline-syntax.mjs` → **OK (208,160 chars)**.
- `node --check tests/phase6-final-package.spec.js` → parse clean.
- `npx playwright test tests/phase6-final-package.spec.js --reporter=list` → **18/18 passed**
  (9 tests × 2 projects).
- `npx playwright test tests/phase6-final-package.spec.js --repeat-each=5 --workers=4` →
  **90/90 passed** (stability).

### 3.2 Full matrix and rollback

- `npx playwright test --reporter=list --workers=2` → **Full matrix: 776/776 passed** (23 app spec
  files plus the Phase 6 guard; includes rollback).
- `npx playwright test tests/phase1-rollback.spec.js --reporter=list` → **2/2 passed**.
- `npx playwright test --list` → **Total: 776 tests in 24 files**.

### 3.3 Gate G4 negative control

- `NB_APP_PATH=<G4 app>` `npx playwright test tests/phase5-e-static-guards.spec.js --reporter=list`
  → **4 failed / 4 passed** (S6-21 2/2 and S6-22 2/2 fail; S6-23/S6-24 pass). Confirms the guards
  still detect a non-candidate app.

### 3.4 Diff review

- `git diff --stat 8321e8c..HEAD -- scripts/notebook-studio.html` → 1 file, **3,774 insertions,
  612 deletions**.
- `git diff -w --stat …` → **3,693 insertions, 531 deletions** (81 whitespace-only changes).
- `git diff --check` → clean (the two documented prior-phase exceptions remain unchanged and are not
  introduced by Phase 6).
- `.gitattributes` pins the audited line endings (app/plan/specs/docs CRLF, baseline fixture raw LF)
  and marks the raw patch `-text -whitespace`, so the patch's byte-faithful source whitespace is not
  reported as a repository whitespace error.
- Feature inventory and intentional compatibility changes: report §4.

### 3.5 Dispositions

- N01–N19 + D001: **20 fixed, 0 disproved, 0 failed, 0 not run**, with N13 (Mermaid/MathJax) and N15
  (SRI/CSP) carrying documented approved deferrals and N16 carrying the blocked live-Actions check.
  Full table: report §5; evidence index §3.

### 3.6 Patch reconstruction

- `docs/remediation/Notebook_Studio_Final.patch` — 234,675 bytes, SHA-256
  `89E9983BC52B8E9EB2C9AE2D2C16255D146B0FCB4C0C61434E582580D55D5BDF`.
- Copy baseline bytes to `<temp>/scripts/notebook-studio.html`, run
  `git apply --whitespace=nowarn Notebook_Studio_Final.patch` → Git blob `84342be6…`, canonical LF
  SHA-256 `85DB8DF9…` (250,240 bytes). The audited Windows checkout is pinned to CRLF by
  `.gitattributes` (SHA-256 `7220600B…`, 256,613 bytes). Guard S7-06 re-runs the canonical proof.

## 4. Deliverables

| Deliverable | Path |
| --- | --- |
| Handoff | `docs/remediation/Notebook_Studio_Phase6_Handoff.md` |
| This record | `docs/remediation/Notebook_Studio_Phase6_Implementation_Record.md` |
| Final report | `docs/remediation/Notebook_Studio_Final_Report.md` |
| Raw patch | `docs/remediation/Notebook_Studio_Final.patch` |
| Evidence index | `docs/remediation/Notebook_Studio_Phase6_Evidence_Index.md` |
| Checksums | `docs/remediation/Notebook_Studio_Phase6_Checksums.sha256` |
| Guard spec | `tests/phase6-final-package.spec.js` |

Checksums cover the app, baseline fixture, plan, patch, report, record, index and handoff; the guard
re-verifies every line.

## 5. Gate G5 status carried in

Gate G5 remains **DECLARED** by the independent auditor
(`docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md`, commit `8666807`), for the tested scope.
Phase 6 does not re-declare it; it re-runs the evidence on the same frozen app.

## 6. What does not change

Storage keys and `np_notebook_state.schemaVersion` = 1; no output persistence; the Studio Bus v2
contract; the single-file distribution; the pinned plan; the rollback fixture; prior records and
QA/audit reports.

## 7. Gate G6 status

Gate G6 status: DECLARED

Only the independent auditor may declare Gate G6. The independent auditor declared it
(`docs/audit/Notebook_Studio_Phase6_Auditor_Decision.md`, commit `a08b38a`) for the tested scope:
the shipped app (blob `84342be6…`, SHA-256 `7220600B…`, 256,613 bytes / 6,373 CRLF / 6,374 lines),
Chromium + Firefox on `file://` + loopback HTTP, all rows S7-01…S7-08, the 776-test matrix, the patch
reconstruction, checksums and rollback. The coder and QA did not declare it. This record and the final
report are coder/QA evidence; the decision lives in the audit file. The Gate G6 map is in report §10;
a blocked check (live GitHub Actions) is carried explicitly and is not counted as a pass.

## 10. Gate G6 declaration

The independent auditor declared **Gate G6: DECLARED** in
`docs/audit/Notebook_Studio_Phase6_Auditor_Decision.md` (commit `a08b38a`) after independently
reproducing the identity, patch reconstruction (including `core.autocrlf=false`), checksums,
dispositions, diff review, rollback, G4 control and the 776-test matrix. Findings AUD-P6-01…04 are
informational: pre-existing whitespace outside Phase 6 (`AUD-P6-01`), nested N13/N15 deferrals and
the N16 blocked sub-check (`AUD-P6-02`), and the process-control nature of S7-08 (`AUD-P6-03`); the
post-decision record alignment is `AUD-P6-04`.

The record status and §7 were updated to `DECLARED` after the decision; the S7-08/S7-05 rerun and the
full-matrix rerun are the required handoff, not new evidence. The auditor, not the coder or QA,
declared the gate.

## 8. Limitations

Carried from Phases 1–5 and re-stated in report §11: tested accessibility subset (not full
WCAG/AT); security verified for the tested matrix and synthetic fixtures only; no offline-execution
claim; real Pyodide/matplotlib/sql.js, OS pickers and CDN-denied operation represented by labelled
doubles or fail-closed checks; live GitHub Actions environment-blocked; SRI/CSP not adopted;
Mermaid/MathJax not implemented. WebKit is outside the matrix.

## 9. QA remediation (QA-P6-01…05)

Independent QA (`docs/audit/Notebook_Studio_Phase6_QAQC.md`, commit `4eff869`) returned **PASS WITH
FINDINGS**; no blocker.

- **QA-P6-01 (Low) closed:** report §8 now names the fixture copy as the byte-exact rollback route
  (LF, 111,401 bytes, `259C0A7E…`); the `git checkout 8321e8c` alternative materializes CRLF
  (114,612 bytes, `7E50E310…`) under `.gitattributes` and is described as behaviorally equivalent.
- **QA-P6-02 (Informational) closed:** report §5 adds explicit row-level counts, including
  `blocked 0`, alongside the N16 blocked sub-check.
- **QA-P6-03/QA-P6-05 (Informational) accepted and recorded:** N13/N15 carry approved deferrals
  inside a `fixed` row rather than a standalone token; S7-02/S7-03/S7-05 are static resolvability
  guards and the behavioral gate evidence remains the full matrix.
- **QA-P6-04 (Informational) closed:** S7-08 now requires the record to say `NOT DECLARED` when a
  decision file exists but is non-affirmative.

No test was weakened, skipped or relaxed; the shipped app is unchanged.
