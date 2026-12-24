# Notebook Studio — Phase 6 handoff (frozen candidate, audit and handoff)

Status: **binding specification for Phase 6 / Gate G6.** Written December 5, 2026 on `wp/phase1`
after Phase 5 closed and the independent auditor declared Gate G5 (`docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md`,
commit `8666807`; record close-out `2465af0`).

Governing plan: `notebook_studio_remediation_plan.md` §9 (Phase 6), §11 (deliverable/evidence
structure) and Gate G6. This handoff does not modify the plan, the rollback fixture, any
prior-phase record, or any QA/audit report. Later batches append dated addenda; rows are never
renumbered.

## 1. Scope and non-negotiables

Phase 6 freezes the shipped app, re-runs the gate evidence on that one candidate, and produces the
final audit package: baseline-to-final diff review, issue-by-issue dispositions, behavioral diff,
raw unified patch, checksums, evidence index, rollback procedure, and the Gate G6 map. It adds **no
application behavior**.

Non-negotiables (carried from Phases 1–5):

- The shipped app stays one self-contained `scripts/notebook-studio.html`; **no runtime dependency,
  CDN, framework, worker or build step is added**. Phase 6 changes are documentation, the generated
  patch/checksums and test-only guards.
- The frozen candidate is the Phase 5 final app and is **not edited in Phase 6**. Its identity is
  blob `84342be6cd84f3ad312ac747aeb2d1c70e76a33c`, SHA-256
  `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C`, 256,613 bytes / 6,373 CRLF /
  6,374 lines.
- The immutable baseline is commit `8321e8c`, blob `d0dddc013c760e3047907d3c7948cede9be85a5a`
  (111,401 bytes, LF SHA-256 `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944`),
  preserved byte-for-byte as `tests/fixtures/rollback-baseline.html`.
- Gates G0–G5 are re-run **on the frozen candidate**; earlier passing builds are not substitutes.
  Blocked is not passed; timeouts and CDN/environment noise are never counted as passes.
- Never weaken, delete, skip or relax a test. Fresh contexts and synthetic fixtures only.
- Acceptance matrix remains Chromium + Firefox on `file://` and loopback HTTP; Chrome/Edge
  supplementary only. WebKit, real OS pickers/permissions, real Pyodide/matplotlib/sql.js, true
  CDN-denied operation and live GitHub Actions remain outside the matrix and are carried as
  documented limitations.
- Gate G6 is declared only by an independent auditor; the coder and QA do not declare it. The
  record reads `NOT DECLARED` until the decision document exists.

## 2. Frozen-candidate and baseline anchors

| Item | Value |
| --- | --- |
| Baseline commit | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Baseline source blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` (111,401 bytes) |
| Baseline LF SHA-256 | `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944` |
| Rollback fixture | `tests/fixtures/rollback-baseline.html` — must equal the baseline byte-for-byte |
| Frozen final blob | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| Frozen final SHA-256 | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| Frozen final size | 256,613 bytes / 6,373 CRLF / 6,374 lines |
| Pinned plan | `notebook_studio_remediation_plan.md`, blob `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` |
| App change since P5 close | none: `git diff 847d743..HEAD -- scripts/notebook-studio.html` is empty |

## 3. Deliverables (all new; prior records untouched)

| Deliverable | Path |
| --- | --- |
| Binding handoff (this file) | `docs/remediation/Notebook_Studio_Phase6_Handoff.md` |
| Implementation record (append-only per batch) | `docs/remediation/Notebook_Studio_Phase6_Implementation_Record.md` |
| Final report: audit, behavioral diff, rollback, G6 map | `docs/remediation/Notebook_Studio_Final_Report.md` |
| Raw unified patch (baseline → frozen final) | `docs/remediation/Notebook_Studio_Final.patch` |
| Test evidence index | `docs/remediation/Notebook_Studio_Phase6_Evidence_Index.md` |
| Deliverable checksums | `docs/remediation/Notebook_Studio_Phase6_Checksums.sha256` |
| Final-package static/reconstruction guards | `tests/phase6-final-package.spec.js` |
| Cycle log | append to `docs/remediation/Notebook_Studio_Cycle_Log.md` |

## 4. Rows (S7-01…S7-08)

| Row | Scenario | Assertions |
| --- | --- | --- |
| S7-01 | Frozen candidate and anchors | Live app blob/SHA-256/bytes/CRLF/lines equal the frozen constants and the record. Baseline fixture equals `d0dddc01…` / `259c0a7e…` / 111,401 bytes. Plan blob is `9941b6ba…`. The app is unchanged since the P5 close (`847d743..HEAD` app diff empty). |
| S7-02 | Gate re-run G0–G5 on the frozen candidate | Full matrix (Chromium + Firefox, `file://` + loopback HTTP) and rollback run on the frozen app; stability, `--list`, inline syntax and the G4 negative control agree. Each of G0–G5 maps to a resolvable evidence pointer. No substituted earlier build. |
| S7-03 | Baseline→final diff review | Recorded `git diff --stat`/`--numstat` for the app; whitespace-insensitive comparison documented; a feature inventory shows every plan §1 feature retained with source/test evidence; unrelated reformatting is either absent or explicitly explained; actual browser matrix recorded. |
| S7-04 | Issue-by-issue dispositions | Every N01–N19 and D001 has exactly one disposition from `fixed`, `disproved`, `deferred (approved)`, `failed`, `blocked`, `not run`, with root cause, change reference, tests/evidence and severity. Blocked/failed/deferred are explicit and never counted as passes. |
| S7-05 | Deliverables, checksums and evidence index | Patch, checksums, evidence index, final report and record exist; checksums verify; the evidence index maps every gate and every S7 row to a command/file; no unresolved placeholder token remains; every claimed deliverable resolves. |
| S7-06 | Patch applicability and byte-exact reconstruction | Applying `Notebook_Studio_Final.patch` to the baseline bytes in a clean temporary directory reconstructs the frozen final source byte-for-byte (equal blob and SHA-256). The patch is a real unified diff generated from `8321e8c` to the frozen app, not hand-written. |
| S7-07 | Safe rollback | The rollback fixture is byte-identical to the baseline; the documented procedure swaps the app back without clearing `localStorage` or deleting saved notebooks/disk files; the rollback spec passes 2/2 on the frozen candidate. |
| S7-08 | Gate G6 map and declaration control | The record/report map each Gate G6 element to evidence; the record says `Gate G6 status: NOT DECLARED` until an independent decision document contains an affirmative declaration with auditor/decision provenance; non-overclaiming limitations are carried; only the auditor declares G6. |

## 5. Evidence commands

Per row, on the frozen candidate at the Phase 6 commit:

- `node tests/check-inline-syntax.mjs`
- `npx playwright test --workers=2` (full matrix; expected 758 tests in 23 files before the Phase 6
  guard is added; the Phase 6 spec adds its own tests and the new total is recorded)
- `npx playwright test tests/phase6-final-package.spec.js --reporter=list`
- `npx playwright test tests/phase1-rollback.spec.js --reporter=list` (2/2)
- `npx playwright test --repeat-each=5 --workers=4` for the Phase 6 spec (stability)
- `npx playwright test --list`
- `NB_APP_PATH=<G4 baseline app> npx playwright test tests/phase5-e-static-guards.spec.js` (negative
  control; expect 4 failed / 4 passed) — the G4 control proves the guards are not vacuous
- `git diff --check`; `git diff --stat 8321e8c..HEAD -- scripts/notebook-studio.html`
- patch reconstruction: copy baseline bytes to `<temp>/scripts/notebook-studio.html`, run
  `git apply --whitespace=nowarn docs/remediation/Notebook_Studio_Final.patch`, compare SHA-256/blob

## 6. Disposition rules

- `fixed`: the defect is resolved and a test/audit trace exists.
- `disproved`: the reported condition was not reproduced as stated; the evidence says why.
- `deferred (approved)`: explicitly out of scope with owner approval (e.g., Mermaid/MathJax parity).
- `failed`: remediation attempted but did not meet the gate.
- `blocked`: required check could not run in this environment; must carry environment detail.
- `not run`: no evidence was produced.

Blocked and not-run rows never count toward a pass. The disposition table is the authoritative
answer; prose summaries must agree with it.

## 7. Stop conditions

Stop and report (do not weaken, skip or fabricate) if:

- the frozen app would need any edit to make a check pass;
- patch reconstruction is not byte-exact for any reason;
- a required gate check is environment-blocked (record `blocked` with detail; do not claim a pass);
- a disposition cannot be supported by existing evidence and would need a new app change;
- the full matrix cannot be run cleanly (timeouts/CORS noise are not passes);
- Gate G6 would be declared by anyone other than the independent auditor.

## 8. Documentation rules

- Phase 6 adds new files and appends to the cycle log; it does not rewrite the plan, the rollback
  fixture, prior records or prior QA/audit reports.
- Record the exact commands, counts, timings, identities and dates. Distinguish verified behavior
  from hypotheses.
- The final report enumerates every N-series and D-series item with disposition, change reference,
  tests and evidence, and lists carried limitations.

## 9. Row index

| Row | Subject |
| --- | --- |
| S7-01 | Frozen candidate and anchors |
| S7-02 | Gate re-run G0–G5 |
| S7-03 | Baseline→final diff review |
| S7-04 | Issue-by-issue dispositions |
| S7-05 | Deliverables, checksums, evidence index |
| S7-06 | Patch applicability and reconstruction |
| S7-07 | Safe rollback |
| S7-08 | Gate G6 map and declaration control |
