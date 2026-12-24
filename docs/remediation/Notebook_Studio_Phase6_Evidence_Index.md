# Notebook Studio — Phase 6 test evidence index

Purpose: map every Phase 6 row and every Phase 0–5 gate to the command or file that carries its
evidence, so each claim resolves. Frozen candidate: app blob `84342be6…`, SHA-256 `7220600B…`,
256,613 bytes / 6,373 CRLF / 6,374 lines. Baseline: `8321e8c`, blob `d0dddc01…`,
SHA-256 `259C0A7E…`.

## 1. Phase 6 rows

| Row | Evidence command / file | Artifact or assertion |
| --- | --- | --- |
| S7-01 | `tests/phase6-final-package.spec.js`; `git hash-object scripts/notebook-studio.html`; `Get-FileHash`; `git diff 847d743..HEAD -- scripts/notebook-studio.html` | Frozen identity and anchors in the report §1 and record §2; empty app diff since P5 close |
| S7-02 | `npx playwright test --workers=2`; `tests/phase1-rollback.spec.js`; `npx playwright test --list`; `node tests/check-inline-syntax.mjs`; `NB_APP_PATH=<G4 control>` P5-E run | Full matrix, rollback 2/2, list, inline syntax, 4 failed / 4 passed negative control |
| S7-03 | `git diff --stat 8321e8c..HEAD -- scripts/notebook-studio.html`; `git diff -w --stat`; report §4 | Diffstat/numstat, feature inventory, intentional compatibility changes |
| S7-04 | Report §5; phase records; `tests/*.spec.js` | N01–N19 + D001 dispositions in the required taxonomy |
| S7-05 | Report §9; this index; `docs/remediation/Notebook_Studio_Phase6_Checksums.sha256` | Deliverables resolve; checksums verify; no pending placeholder |
| S7-06 | `docs/remediation/Notebook_Studio_Final.patch`; guard S7-06 | Apply to baseline in a temp dir → byte-exact frozen final |
| S7-07 | Report §8; `tests/fixtures/rollback-baseline.html`; `tests/phase1-rollback.spec.js` | Byte-identical baseline; notebooks preserved; no storage clear |
| S7-08 | Report §10; record §6 | Gate G6 map; `NOT DECLARED` until an independent auditor decision |

## 2. Gates G0–G5

| Gate | Evidence |
| --- | --- |
| G0 | Baseline commit/blob/SHA in report §1; rollback fixture byte copy; committed harness (`playwright.config.js`, `tests/`) |
| G1 | `tests/phase1-persistence.spec.js`, `tests/phase1-import.spec.js`, `tests/phase1-rollback.spec.js`; `docs/audit/Notebook_Studio_Phase1_Auditor_Decision.md` |
| G2 | `tests/phase2-security.spec.js`, `tests/phase2b-js-isolation.spec.js`, `tests/phase2-qa-strengthening.spec.js`; `docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md`, `..._Phase2B_...` |
| G3 | `tests/phase3-*.spec.js`; `docs/audit/Notebook_Studio_Phase3*_Auditor_Decision.md` |
| G4 | `tests/phase4-*.spec.js`; `docs/audit/Notebook_Studio_Phase4*_Auditor_Decision.md` |
| G5 | `tests/phase5-*.spec.js`; `docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md` (Gate G5 declared, commit `8666807`) |

## 3. Disposition evidence by finding

| Finding | Primary spec(s) |
| --- | --- |
| N01 | `phase2b-js-isolation.spec.js` |
| N02 | `phase2-security.spec.js`, `phase2-qa-strengthening.spec.js` |
| N03 | `phase2-qa-strengthening.spec.js`, `phase4-e-failure-ux.spec.js` |
| N04, N05, N11, D001 | `phase1-persistence.spec.js` |
| N06 | `phase3-determinism.spec.js`, `phase3-c-run-all.spec.js`, `phase3-b-pyodide-queue.spec.js` |
| N07 | `phase3-b-pyodide-queue.spec.js` |
| N08 | `phase1-import.spec.js`, `phase4-a-format.spec.js` |
| N09 | `phase4-b-jupyter.spec.js` |
| N10 | `phase4-d-studio-bus.spec.js` |
| N12 | `phase2-security.spec.js`, `phase2-qa-strengthening.spec.js`, `phase4-e-failure-ux.spec.js` |
| N13 | `phase4-c-markdown.spec.js`, `phase5-d-inventory-permissions.spec.js` |
| N14 | `phase2-security.spec.js` |
| N15 | `phase5-c-dependency-ci.spec.js` |
| N16 | `tests/*.spec.js`, `.github/workflows/playwright.yml`, `phase5-c-dependency-ci.spec.js` |
| N17 | `phase4-e-failure-ux.spec.js` |
| N18 | `phase3-d-retention.spec.js`, `phase5-b-ui-states.spec.js` |
| N19 | `phase3-e-runtime-limits.spec.js` |

## 4. Spec inventory (23 app specs + Phase 6 guard)

`phase1-persistence`, `phase1-import`, `phase1-rollback`, `phase2-security`,
`phase2b-js-isolation`, `phase2-qa-strengthening`, `phase3-determinism`, `phase3-b-pyodide-queue`,
`phase3-c-run-all`, `phase3-d-retention`, `phase3-e-runtime-limits`, `phase3-f-static-guards`,
`phase4-a-format`, `phase4-b-jupyter`, `phase4-c-markdown`, `phase4-d-studio-bus`,
`phase4-e-failure-ux`, `phase4-f-static-guards`, `phase5-a-accessibility`, `phase5-b-ui-states`,
`phase5-c-dependency-ci`, `phase5-d-inventory-permissions`, `phase5-e-static-guards`,
`phase6-final-package` (Phase 6 guard).

## 5. Commands

```text
node tests/check-inline-syntax.mjs
npx playwright test tests/phase6-final-package.spec.js --reporter=list
npx playwright test --workers=2
npx playwright test --repeat-each=5 --workers=4
npx playwright test tests/phase1-rollback.spec.js --reporter=list
npx playwright test --list
$env:NB_APP_PATH='<G4 control app>'; npx playwright test tests/phase5-e-static-guards.spec.js
git diff --check
git diff --stat 8321e8c..HEAD -- scripts/notebook-studio.html
git diff -w --stat 8321e8c..HEAD -- scripts/notebook-studio.html
```

Exact results (counts, timings, dates) are in
`docs/remediation/Notebook_Studio_Phase6_Implementation_Record.md` §3.
