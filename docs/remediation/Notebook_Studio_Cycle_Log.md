# Notebook Studio remediation cycle log

Workflow: coder → QA/QC → auditor, per the sibling Studio remediation convention.
Orchestrator never edits `scripts/` or `tests/`; all code and test changes go through the coder.

## Preflight — Phase 1 — 2026-12-01

- Scope: Notebook Studio Phase 1 (N04, N05, N08, N11 + D001 native-save race) per
  `notebook_studio_remediation_plan.md` §4 and
  `docs/Notebook_Studio_Phase1_Coder_Handoff.md`.
- Branch: `wp/phase1`, created from `main` at `8321e8c00ff917cc61c97964bfd6365610f15137`.
- Baseline application: `scripts/notebook-studio.html`, blob
  `d0dddc013c760e3047907d3c7948cede9be85a5a`; LF SHA-256
  `259c0a7ed880e90c34e2409696494a83cfd59326e33cea4cc1914af9770ad944`;
  checkout CRLF SHA-256 `7e50e310d274064ccc68a8401013251b4f4a88114da32e98293d245fc5c0b06c`.
- Environment: Node v24.20.0, Playwright 1.65.1, Chromium/Firefox installed;
  Chrome and Edge system channels available for supplementary runs.
- Baseline test state: no committed remediation suite existed. The checkout carried an
  untracked stock Playwright template (`tests/example.spec.js`, external playwright.dev)
  and a minimal CI/config scaffold. Phase 1 must replace these with a local suite.
- Sibling review carried into the brief: Notepad G1/P01–P03, P11, P16 and
  Markdown R13/R14 snapshot-before-export concepts. Non-applicable sibling work
  (gutter, diff, search, print, Studio Bus protocol, execution isolation) is excluded.
- Iteration cap: 3. A QA/QC FAIL or auditor REJECT consumes one iteration.
- Git: local commits only; never push.

## Task status

| Task | Status | Iterations | Evidence |
| --- | --- | --- | --- |
| Phase 1 (N04,N05,N08,N11,D001) | **DONE — G1 approved** | 4 coder passes | implementation record; QA/QC reports; auditor decision AUD-1 |

## DONE — Phase 1 — 2026-12-02

- Final candidate: `wp/phase1` HEAD `c5554e253e2d3e0176bb123c260f0eb866c12558`;
  application blob `f0dae4680f4706fa756a49918dbd411053728418`; CRLF SHA-256
  `be504467247a1aa70950f4ecbd43d4464741aa071a16cd2f64c63a359808aa26`
  (140,716 bytes, 3,757 CRLF); LF SHA-256
  `f3c20e1b76b27e42bdd6ffd2230764a56aaaa1da82f95c210c8f7f897369c502`
  (136,959 bytes). Pinned plan and byte-faithful rollback fixture unmodified.
- Final evidence: 188/188 Chromium + Firefox matrix on `file://` and loopback HTTP;
  2/2 rollback; 190 tests listed; 100/100 repeat stability; inline syntax OK (98,487 chars).
  Pre-fix `098790b` AUD-1 rows 12 failed / 0 passed; baseline `8321e8c` AUD-1 rows
  12 failed / 0 passed. Earlier controls remain in the implementation record §5.
- G1: independent auditor `DECISION: APPROVE` on `c5554e2`, after one `DECISION: REJECT`
  on `098790b` for AUD-1 and evidence inaccuracies. The remediation moved
  `syncActiveEditorsToModel()` above the recovery guard and added direct syncs at
  `switchNotebook`, `closeNotebook`, and `loadStarterNotebook`, with three recovery-mode
  regression rows. See `docs/audit/Notebook_Studio_Phase1_Auditor_Decision_AUD1.md`.
- Commits: `def8b4a`/`c6c81fa`/`ac083f5`/`172dbca` (cycle 1), `2dd158c`/`8f42103`/`052195e`
  (cycle 2), `27f1c48`/`afed4b0`/`098790b` (NEW-4), `3c54ecb`/`4090f84`/`53bc1af` (AUD-1),
  `c5554e2` (record-only LF digest / I4-2). Nothing pushed or merged.
- Non-blocking follow-ups carried forward: repaired-recovery envelope has no UI clear route;
  import toast wording in recovery mode; global `stateDirty` close-prompt semantics; CI not
  executed and rollback spec not CI-covered; real OS picker / Pyodide / SQL / CDN limits;
  close-during-pending-native-write has no committed row.
- Cap note: four coder passes were used. The fourth was a narrow auditor-remediation pass
  after the G1 REJECT, limited to AUD-1 and the required evidence corrections.
