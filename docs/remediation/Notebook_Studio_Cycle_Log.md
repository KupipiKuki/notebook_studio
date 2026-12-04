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
| Phase 1 follow-up batch (F1–F6) | **DONE — coder pass complete, pending independent QA/QC + auditor** | 1 coder pass | implementation record §15 |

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

## DONE — Phase 1 follow-up batch (F1–F6) — 2026-12-02

- Scope: closes the auditor's non-blocking follow-ups (§6 of
  `docs/audit/Notebook_Studio_Phase1_Auditor_Decision_AUD1.md`) per
  `docs/remediation/Notebook_Studio_Phase1_Followup_Handoff.md`, plus one user-directed
  behavior change. Not Phase 2. Started from `wp/phase1` `54f6c1f` (clean tree).
- F1 (**user-approved behavior change**): per-notebook unsaved-to-file tracking — a notebook
  with session changes never saved to a `.nb` file prompts on close (active or inactive,
  regardless of the global browser-save flag); the flag survives reload, persisted additively
  in the workspace payload as `unsavedNotebookIds` (`schemaVersion` stays 1); cleared only by a
  delivered notebook save. This supersedes the global-`stateDirty` close semantics recorded in
  implementation record §11 (history kept).
- F2: command-palette `Download preserved storage backup` / `Clear preserved storage backup`
  for a `reason: 'repaired'` envelope (confirm-gated; removes only the recovery key), with the
  marked commands removed after a successful clear/discard. F3: recovery-mode import toast
  `storage not written (recovery mode)`. F4: editor-read failure during a browser save degrades
  to an honest `nothing was saved` state. F5: the Save As handle is bound/renamed only while the
  notebook still exists (close during a pending write). F6: `tests/phase1-rollback.spec.js`
  added to the CI Playwright command with the Chromium+Firefox matrix decision recorded.
- Commits: `472b58c` (app + tests + CI), then the record/cycle-log docs commit. Nothing pushed
  or merged. The pinned plan, the rollback fixture, prior audit/QA docs and the handoff document
  are unmodified.
- Evidence (coder-measured, see record §15.4/§15.5): 228/228 persistence+import matrix
  (Chromium + Firefox × `file://` + loopback HTTP), 2/2 rollback, 230 tests listed,
  140/140 stability (`--grep "N1-31|N1-32|N1-33|N1-34|N1-35|N1-38" --repeat-each=5`),
  inline syntax OK (109,389 chars). Final app identity: blob
  `950098db288ace5ee28699a3d1a457bc60c889c6`; CRLF 151,657 bytes /
  `58fc63990cb802f862daf1ed1e2915e3127879de2e75ed21b67266f670212cb0` (3,960 CRLF lines); LF
  147,698 bytes / `0f39262653ca41d86221cd77fa5d3d77a84a36ffc5cb09044b4dc0306cfe6704`.
- Unrun items unchanged (record §9): CI has still never been executed; WebKit remains a
  supplementary run outside the committed matrix; real OS picker behavior remains
  automation-unverifiable; Pyodide/SQL/CDN unchanged.
- Remediation pass (same day, QA/QC I5-1, commit `8e51a3e` + docs): `Clear preserved storage
  backup` made a durable overwrite path — the repaired workspace is saved over `np_notebook_state`
  first, the envelope is removed only after a successful save, and a save failure keeps the backup
  with an honest toast; N1-37 rewritten (real UI) for overwrite + reload durability. Handoff §2
  carries a dated correction note; record §10/§15 updated; new identity blob
  `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8`, evidence 228/228, 2/2 rollback, 230 listed,
  40/40 stability, inline syntax OK (110,461 chars).
- Coverage pass (same day, commit `dbbb8c1` + docs): N1-40 (real UI) covers the §15.7 failure
  branch — with an `np_notebook_state` write denial the clear keeps the envelope, the payload stays
  byte-identical and the failure toast is honest; no app change, identity unchanged. Evidence
  232/232 (persistence+import), 2/2 rollback, 234 listed, 40/40 stability (`N1-37|N1-40`),
  inline syntax OK (110,461 chars).
- Acceptance not declared by the coder; independent QA/QC and auditor review follow.

## P2-A coder pass — Phase 2 (N02, N03, N12, N14, resize bounds) — 2026-12-02

- Scope: passive render/export trust boundaries only, per
  `docs/remediation/Notebook_Studio_Phase2A_Handoff.md` (binding) and
  `docs/security/Notebook_Studio_Trust_Model.md`. N01 (JavaScript execution realm) is P2-B and
  untouched. Started from `wp/phase1` `3b4359f` (clean tree).
- App: transient structured `cell.outputModel` with the single shared renderer (live = restore);
  CSS previews in a `sandbox=""` + CSP iframe (never a host `<style>`); HTML previews keep
  `allow-scripts allow-modals allow-forms` (never same-origin) and are no longer auto-restored
  (documented placeholder compatibility change); fail-closed Markdown via shared
  `sanitizeMarkdownHtml` at production/restore/export; error log rows rebuilt with textContent +
  delegated `data-*` events (no inline handlers, no `window.copyErrorText`/`window.dismissError`);
  resize messages require a matching iframe source and finite height `[0, 20000]`; exports are
  static/inert and JSON export emits persisted fields only (`toPersistedCell` shared with
  `saveState` and the `.nb` save serialization — outputModel never reaches disk).
- Tests: new `tests/phase2-security.spec.js` (S2-01..S2-12, both origins × both browsers);
  `tests/helpers.js` gained the `NB_APP_PATH` override, labeled SQL/Pyodide renderer-path doubles
  and an additive `trackErrors` extra-allow parameter. No existing test skipped/weakened/edited.
- Evidence (coder-measured, record §5): 54/54 security rows (27 per browser, file+http),
  288/288 full matrix, 270/270 stability (`--repeat-each=5`), 2/2 rollback, 288 tests listed,
  inline syntax OK (125,986 chars). Negative control on byte-exact `3b4359f` via `NB_APP_PATH`:
  38 failed / 16 passed — S2-01/04/04b/05/06/07/08/09/10/12 fail on every browser/origin
  combination; S2-02/03/11a/11b are pre-green regression guards. Final identity: blob
  `587d13076cd20ee21a00f1bdbcdad1511938464c`; CRLF 168,835 bytes /
  `7d3e47b06f363952896f7067e9493427c7e2bbf5fd5efbd4504782e3a0ba3bd1` (4,388 lines); LF 164,448
  bytes / `00618a38cf4c53bb9a0c68c4588c2946e3a042a4a926c58fcf03a26d622b6635`.
- Notes: handoff §8.2's PowerShell extraction snippet corrupts the app bytes (record §5);
  QA/auditor reports and the auditor decision are intentionally not created by the coder.
- Acceptance not declared by the coder; independent QA/QC and auditor review follow before G2.

## P2-A QA/QC pass - Phase 2 (independent review of d88e1f9) - 2026-12-02

- Reviewer: QA/QC (independent). Subject: coder commit `d88e1f9` on top of `3b4359f`, branch
  `wp/phase1`. Verdict: **PASS WITH FINDINGS**. The auditor decision and G2 are not part of this
  entry.
- Report: `docs/audit/Notebook_Studio_Phase2A_QAQC.md`. N02, N03, N12, N14 and the resize bounds
  were re-derived from the source and by independent runtime probes, not from the coder's report.
- Per-S2-row verdicts: S2-01..S2-12 all PASS (S2-11a/11b PASS as proxies only - the real sql.js
  and Pyodide engines were not exercised; S2-02/03/11a/11b are pre-green regression guards).
- Findings: **QA-P2A-01** (Medium) the CSS preview iframe does not apply the cell's CSS - the CSS
  is inserted as raw `<body>` text, so the sample target box is unstyled, the CSS source is shown as
  literal text, and cell markup is parsed as HTML inside the preview (inert only via `sandbox=""` +
  CSP) - reported to the coder, app not changed by QA. **QA-P2A-02** (Low) trust-model/record wording
  about the CSS preview `<style>`. **QA-P2A-03** (Low) the coder's `270/270` stability evidence was
  not reproducible (QA's first run: 267/270, 3 Firefox CDN-load timeouts; the 60 s `page.goto`
  timeout is dominated by the 30 s per-test timeout). **QA-P2A-04** (applied, test-only)
  `test.setTimeout(120000)` in `tests/phase2-security.spec.js`; no assertion changed.
  **QA-P2A-05** (Info) DOMPurify pinned to 3.0.9. **QA-P2A-06** (Low) `NB_APP_PATH` redirects the
  whole suite. **QA-P2A-07** (Info) `trackErrors` allowlists are substring filters.
  **QA-P2A-08** (Low) S2-07's whole-document substring ban on `output`.
- QA evidence (independent runs): security spec 54/54 (chromium 27 = 13 @file + 13 @http + 1 static;
  firefox 27 same); full matrix 316/316 (158 per browser); stability `--repeat-each=5` 270/270
  after QA-P2A-04; rollback 2/2; new QA strengthening spec 28/28; `--list` 316 tests in 5 files;
  inline syntax OK (125,986 chars); `node --check` exit 0.
- Negative control: byte-exact `3b4359f` extracted with `cmd /c "git show 3b4359f:scripts/
  notebook-studio.html > file"`; `git hash-object` = `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` =
  `git rev-parse 3b4359f:scripts/notebook-studio.html` (148,761 bytes); the app boots (38 property
  failures, 0 timeouts). Result **38 failed / 16 passed**: S2-01/04/04b/05/06/07/08/09/10 fail on
  all four browser/origin combinations and S2-12 on both browsers; S2-02/03/11a/11b are pre-green
  regression guards. No test was altered to make the pre-fix run green.
- Identity re-derived: `git rev-parse HEAD` = `d88e1f92103a0c20770cc6c2d738e8b13552c95f`;
  `HEAD:scripts/notebook-studio.html` = `587d13076cd20ee21a00f1bdbcdad1511938464c`; CRLF 168,835
  bytes / `7d3e47b06f363952896f7067e9493427c7e2bbf5fd5efbd4504782e3a0ba3bd1`; LF 164,448 bytes /
  `00618a38cf4c53bb9a0c68c4588c2946e3a042a4a926c58fcf03a26d622b6635`; 4,387 CRLF pairs / 4,388 lines
  / 4,077 non-blank lines; scoped `git diff --check` clean. All values match the coder record.
- QA changes committed: this report, `tests/phase2-qa-strengthening.spec.js` (7 rows x 2 origins x
  2 browsers), the QA-P2A-04 timeout, and this cycle-log line. The application, the trust model,
  the implementation record, the handoff, the pinned plan and `tests/fixtures/rollback-baseline.html`
  were not modified. Nothing pushed, merged, reset, cleaned, stashed or switched.

## Remediation pass — Phase 2 P2-A QA findings (QA-P2A-01/-02/-05/-06/-08) — 2026-12-02

- QA/QC verdict on `d88e1f9`: PASS WITH FINDINGS (`docs/audit/Notebook_Studio_Phase2A_QAQC.md`,
  QA commit `5024106`). Coder remediation pass on `wp/phase1` (parent `5024106`); nothing pushed,
  merged, reset, cleaned, stashed or switched. Pinned plan and rollback fixture untouched; the QA
  report and QA strengthening spec not edited; QA-P2A-04's test-only timeout kept.
- QA-P2A-01 (Medium): the CSS preview now carries the neutralized cell CSS as a second `<style>`
  element in the preview `<head>` (sample box `id="css-preview-sample"`); the stylesheet is really
  applied inside the sandboxed iframe, cell text can never become preview markup/body text,
  `sandbox=""` + CSP unchanged. S2-01 strengthened accordingly (computed-style assertions inside
  the preview, payload-inertness element counts, host isolation kept).
- QA-P2A-08 (Low): S2-07's whole-download `'output'` substring bans replaced with exact key-set +
  key-level transience assertions (download + storage); strictly stronger, nothing weakened.
- QA-P2A-06 (Low): `NB_APP_PATH` override now emits an unmistakable console.warn banner with the
  resolved path at helper module load; default behavior unchanged.
- QA-P2A-05 (Informational): DOMPurify bumped `3.0.9` -> `3.5.1` (latest 3.x, same cdnjs path, same
  API, no new dependency). Kept: the 20-payload QA-S2-02 battery, all fail-closed rows, the full
  matrix and the stability runs stayed green on 3.5.1.
- QA-P2A-02 (Low): resolved by the fix; trust-model rule 1 and the implementation record now
  accurately describe the preview `<style>` (record §8.4).
- Evidence (record §8.3): security 54/54 (27 per browser), QA strengthening 28/28, full matrix
  316/316, stability 270/270 (security) + 140/140 (strengthening) with `--repeat-each=5`, rollback
  2/2, 316 tests listed, inline syntax OK (126,451 chars). Negative control re-run on byte-exact
  `3b4359f` via `NB_APP_PATH` (cmd /c extraction, `git hash-object` == `6ab704b9...` verified):
  38 failed / 16 passed, classification unchanged.
- New app identity: blob `316ea8aeb03f25ae45b2628e08bf833733ee73f7`; CRLF 169,302 bytes /
  `3e20728908c1e3409ef23ee65f8dc81352699022e64179cefdc2e64bfad036fc` (4,395 lines); LF 164,908
  bytes / `e25ffa99601a553c8221d2d5e9fd165115f1407423c87608d9bbb5848c58deca`; scoped
  `git diff --check` clean.
- Acceptance not declared by the coder; QA re-verification and the independent auditor decision
  follow before G2.

## P2-A QA/QC re-verification - remediation pass `de7f3d4` (independent) - 2026-12-02

- Reviewer: QA/QC (independent). Subject: coder remediation commit `de7f3d4` on top of the QA/QC
  review commit `5024106`, branch `wp/phase1`. Final verdict: **PASS** (P2-A batch only; the
  auditor decision and G2 are NOT part of this entry). Report section: `docs/audit/
  Notebook_Studio_Phase2A_QAQC.md` §12 "Remediation re-verification".
- Findings: **QA-P2A-01 CLOSED** - the CSS preview `<head>` now carries the neutralized cell CSS
  as a real `<style>` element; verified at runtime on both browsers: the sample target computes
  `rgb(7,7,7)`/`italic`, the preview body computes `rgb(9,9,9)`, the CSS source is no longer
  body text, `body.children` is exactly `DIV#css-preview-sample`, and a
  `</style><script>/<img onerror>` payload creates 0 script/img/onerror elements (`sandbox=""`
  and the CSP meta unchanged; the CSP also blocks `@import`/`url()` in both browsers).
  **QA-P2A-02 CLOSED** (trust model §3 rule 1 now matches the implementation).
  **QA-P2A-03/-04 CLOSED/KEPT** (`test.setTimeout(120000)` kept; stability 270/270 and 140/140).
  **QA-P2A-05 CLOSED** (DOMPurify 3.0.9 -> 3.5.1, same cdnjs path, runtime version verified,
  sanitizer config byte-identical, independent 28-payload battery clean on both browsers).
  **QA-P2A-06 CLOSED** (the `NB_APP_PATH` override banner is visible when set, silent when
  unset). **QA-P2A-08 CLOSED** (S2-07 is key-level and strictly stronger). **QA-P2A-07** remains
  an accepted informational residual, unchanged. **QA-P2A-09** (new, informational, non-blocking):
  the implementation record §8.1 says the strengthened S2-01 "removes its former extraAllow
  list" - S2-01 never had one; the substantive claim is true, only the framing is inaccurate.
- Strengthened S2-01 proven non-vacuous by a mutation control (a throw-away `%TEMP%` mutant that
  keeps the preview iframe but puts the cell CSS back into the preview `<body>`): the row fails
  on the applied-CSS assertion (`Expected "rgb(1, 2, 3)", Received "rgb(0, 0, 0)"`) on all four
  browser/origin combinations. The mutant was deleted; the repository application was never
  edited by QA.
- Negative control A (regression guard for QA-P2A-01): byte-exact `d88e1f9` app extracted with
  `cmd /c "git show d88e1f9:scripts/notebook-studio.html > file"`; `git hash-object` ==
  `587d13076cd20ee21a00f1bdbcdad1511938464c` == `git rev-parse d88e1f9:scripts/notebook-studio.html`
  (164,448 bytes). S2-01 fails 4/4 with "#css-preview-sample not found" - i.e. on the preview
  content defect, not on host injection (the host-isolation assertions still pass on `d88e1f9`).
  Negative control B (pre-P2-A baseline `3b4359f`, `git hash-object` == `6ab704b9…` verified):
  full security spec 38 failed / 16 passed, classification unchanged from QA §5.
- QA evidence (independent runs on the remediated app): security spec 54/54 (chromium 27 =
  13 @file + 13 @http + 1 static, firefox 27 same); QA strengthening spec 28/28 (chromium 14,
  firefox 14); full matrix 316/316 (158 per browser); stability `--repeat-each=5` 270/270
  (security) and 140/140 (QA strengthening); rollback 2/2; `--list` 316 tests in 5 files; inline
  syntax OK (126,451 chars); `node --check` exit 0 on the checker and on all three test files.
- Identity re-derived: `git rev-parse HEAD` = `de7f3d49ec119cb045e2b4a0b9e6eee4a88eec5f`;
  `HEAD:scripts/notebook-studio.html` = `316ea8aeb03f25ae45b2628e08bf833733ee73f7`; CRLF 169,302
  bytes / `3e20728908c1e3409ef23ee65f8dc81352699022e64179cefdc2e64bfad036fc`; LF 164,908 bytes /
  `e25ffa99601a553c8221d2d5e9fd165115f1407423c87608d9bbb5848c58deca`; 4,394 CRLF pairs / 4,395
  lines / 4,084 non-blank; scoped `git diff --check` clean. All values match the coder record §8.2.
- Scope guards re-checked: no P2-B work (the app diff contains only the DOMPurify version and the
  CSS-preview `<style>`), no storage-key/schema/Studio-Bus change, no output persistence, no
  `.nb` round-trip regression, no test weakening/skip (no `.skip`/`.only`/`fixme` anywhere), the
  pinned plan and `tests/fixtures/rollback-baseline.html` byte-unchanged, and the coder did not
  touch the QA report, the QA strengthening spec, or any prior report.
- Blocked (not passed): real sql.js and real Pyodide/matplotlib paths (doubles only), WebKit,
  CDN availability, native OS pickers, and the auditor decision / G2.
- QA change committed in this pass: QA report §12 + the pointer note at the top of the report,
  plus this cycle-log line. No application change, no test change, nothing pushed, merged, reset,
  cleaned, stashed or switched.

## Remediation pass — Phase 2 P2-A auditor findings (AUD-P2A-01/-02/-03/-04) — 2026-12-02

- Independent auditor decision on the P2-A chain: **APPROVE WITH FINDINGS**
  (`docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md`, commit `5f6a51a`, HEAD reviewed
  `8dce39e`). Coder remediation pass on `wp/phase1` (parent `5f6a51a`); nothing pushed, merged,
  reset, cleaned, stashed or switched. Pinned plan, rollback fixture, QA report(s) and the
  auditor decision untouched.
- AUD-P2A-01 (Low): `executeHtml` neutralizes only the user CSS text (the app's `<style>` wrapper
  tags stay intact); `buildHtmlPreviewFrame` no longer neutralizes the whole companion string —
  the HTML preview keeps its chrome `<style>` separate from the companion stylesheet and the
  html/body reset (margin 0 / white background / overflow hidden) applies again. `</style`
  breakout protection preserved (user CSS still neutralized at the producer); CSS-cell preview
  path byte-unchanged. S2-02 gained the load-bearing regression assertions (2 head `<style>`
  elements; body computes 0px / rgb(255,255,255) / hidden) — verified failing 4/4 on pre-fix
  `8dce39e` (blob `316ea8ae...`, byte-exact `NB_APP_PATH`) and passing on `3b4359f` (S2-02 stays
  pre-green; negative-control classification unchanged).
- AUD-P2A-02 (Low): trust-model status line now cites the current blob, the remediation commits,
  and the engine-path reality (committed matrix = labeled doubles; real sql.js separately probed
  green by the auditor; real Pyodide/matplotlib remains blocked).
- AUD-P2A-03 (Low): `playwright.config.js` sets `timeout: 120000` globally (test-only; no
  assertion change); QA-P2A-04's spec-level timeout kept. Full matrix re-run at default
  parallelism with no boot-timeout class.
- AUD-P2A-04 (Informational): `executePython` registers `activeOutputSink` only after
  `getPyodide()` resolves, inside the existing try/finally — a rejected loader can no longer
  leave a stale sink. No success-path change, no new test (per the remediation brief).
- AUD-P2A-05 (Informational): not changed — documented for P2-B as a design constraint (the
  isolated realm must own or verify the sanitizer).
- Evidence (record §9.3): security 54/54 (27 per browser), QA strengthening 28/28, full matrix
  316/316 at default parallelism (no boot timeouts), stability 270/270 (security) + 140/140
  (strengthening) with `--repeat-each=5`, rollback 2/2, 316 tests listed, inline syntax OK
  (127,108 chars). Negative control on byte-exact `3b4359f` (cmd /c extraction, `git hash-object`
  == `6ab704b9...` verified): 38 failed / 16 passed, zero boot timeouts.
- New app identity: blob `70c1af89a2164a1ae6ea693cbfdf07a02c301481`; CRLF 169,965 bytes /
  `bf87f88417b1af67ac0b2b36cdb77cf08fe1303cf17f0af98a21a2677aaeaf9c` (4,404 lines); LF 165,562
  bytes / `47c0ab355161b17f362927fb620751fd31658d1e304c8ad772f7b8374c7288d4`; scoped
  `git diff --check` clean.
- Acceptance not declared by the coder; QA re-verification and the auditor's amended decision
  follow before G2.

## P2-A QA/QC re-verification - auditor remediation pass `6eb0a7d` (independent) - 2026-12-02

- Reviewer: QA/QC (independent). Subject: coder remediation commit `6eb0a7d` on top of the
  independent auditor decision `5f6a51a` (which reviewed `8dce39e`), branch `wp/phase1`. Final
  verdict: **PASS** (P2-A batch only; the auditor decision and G2 are NOT part of this entry).
  Report section: `docs/audit/Notebook_Studio_Phase2A_QAQC.md` §13 "AUD remediation
  re-verification".
- **AUD-P2A-01 CLOSED** - the HTML preview no longer merges the companion CSS into the chrome
  stylesheet. Verified on both browsers: the preview `<head>` holds 2 `<style>` elements
  (companion + chrome), the preview body computes `margin 0px` / `rgb(255,255,255)` /
  `overflow hidden` (identical to the pre-P2-A values the auditor measured), the companion CSS
  still applies inside the iframe (`rgb(1,2,3)`), a `</style><script>/<img onerror>` payload in
  the companion CSS creates 0 elements, the CSS-cell preview path is byte-unchanged
  (`sandbox=""`, CSP, applied CSS) and the host is untouched. QA reproduced the auditor's pre-fix
  table on the byte-exact `8dce39e` app (1 style, margin 8px, transparent background, overflow
  visible) and confirmed the fix restores parity.
- **S2-02's new assertions are load-bearing**: byte-exact `8dce39e` app
  (`git hash-object` = `316ea8aeb03f25ae45b2628e08bf833733ee73f7` = `git rev-parse
  8dce39e:scripts/notebook-studio.html`, 164,908 bytes) -> S2-02 fails **4/4** on the head-style
  signature (`Expected: 2 / Received: 1`); **4/4** pass on `6eb0a7d`.
- **AUD-P2A-02 CLOSED** - the trust-model status line now cites
  `70c1af89a2164a1ae6ea693cbfdf07a02c301481`, which equals
  `git rev-parse HEAD:scripts/notebook-studio.html`; the engine-path disclosure is accurate (the
  committed matrix uses labeled doubles, the real sql.js path was probed green by the auditor
  separately, the real Pyodide/matplotlib path remains blocked).
- **AUD-P2A-03 CLOSED** - `playwright.config.js` sets a global `timeout: 120000` (test-only, 7
  inserted lines, no assertion touched); QA-P2A-04's spec timeout is kept; the full matrix at
  default parallelism is 316/316 with **0** boot-timeout-class failures.
- **AUD-P2A-04 CLOSED** - `executePython` awaits `getPyodide()` before registering the sink.
  Decisive probe (both browsers): after a rejected load a late stdout callback now adds nothing
  to the failed cell (on `8dce39e` it produced `loader boomLATE-STDOUT`, 2 lines - the stale
  sink); the cell success path is unchanged (`Out: PY-OK`).
- **AUD-P2A-05 unchanged** (informational, P2-B design constraint; not a P2-A defect).
  **QA-P2A-10** (new, informational, non-blocking): stdout emitted by the Pyodide loader itself is
  no longer attributed to the running cell (intended consequence of the auditor's requested
  change; the real Pyodide path is blocked, so the real-world size of the delta is unverified).
- Scope guards re-checked: no P2-B work, no storage-key/schema/Studio-Bus change, no output
  persistence, no dependency change (`package.json`/`.github` untouched across the whole chain),
  no test weakening (no `.skip`/`.only`/`fixme`; the coder's spec diff is +20/-0), the pinned plan
  and the rollback fixture byte-unchanged, and QA-P2A-04's timeout still present.
- QA evidence (independent runs on the remediated app): security spec 54/54 (chromium 27 = 13
  @file + 13 @http + 1 static, firefox 27 same); S2-02 alone 4/4; QA strengthening 28/28
  (chromium 14, firefox 14); full matrix 316/316 at default parallelism (158 per browser, 0
  boot-timeout class); stability `--repeat-each=5` 270/270 (security) and 140/140 (QA
  strengthening); rollback 2/2; `--list` 316 tests in 5 files; inline syntax OK (127,108 chars);
  `node --check` exit 0 on the checker, both specs, the helpers and the config.
- Negative control B (pre-P2-A baseline `3b4359f`, `git hash-object` == `6ab704b9...` verified,
  148,761 bytes): full security spec **38 failed / 16 passed**, **0** goto/selector timeouts, 38
  assertion failures - the pre-fix app booted and the classification is identical to QA §5 and
  auditor §3 Control B (S2-02/03/11a/11b remain pre-green regression guards).
- Identity re-derived: `git rev-parse HEAD` = `6eb0a7dee50c1c4d56a94db5a8b3d724d7a657ef`; app blob
  `70c1af89a2164a1ae6ea693cbfdf07a02c301481`; CRLF 169,965 bytes /
  `bf87f88417b1af67ac0b2b36cdb77cf08fe1303cf17f0af98a21a2677aaeaf9c`; LF 165,562 bytes /
  `47c0ab355161b17f362927fb620751fd31658d1e304c8ad772f7b8374c7288d4`; 4,403 CRLF pairs / 4,404
  lines / 4,093 non-blank; scoped `git diff --check` clean for the remediation and for the whole
  chain. All values match the coder record §9.2.
- Blocked (not passed): real sql.js and real Pyodide/matplotlib paths (labeled doubles only; the
  real sql.js result stays credited to the auditor's separate probe), WebKit, CDN availability and
  outage behavior, native OS pickers, and the auditor decision / G2.
- QA change committed in this pass: QA report §13 + the pointer note at the top of the report,
  plus this cycle-log line. No application change, no test change, no auditor-decision or
  implementation-record edit; nothing pushed, merged, reset, cleaned, stashed or switched.

## P2-A auditor amendment - AUD remediation re-verified (independent) - 2026-12-02
- Decision amended from APPROVE WITH FINDINGS to APPROVE (docs/audit/Notebook_Studio_Phase2A_Auditor_Decision.md 12): AUD-P2A-01/-02/-03/-04 closures independently re-derived (preview chrome-reset table restored on both browsers; new S2-02 assertions fail 4/4 at the head-style signature on byte-exact 8dce39e and pass 4/4 on 70c1af89, still pre-green on 3b4359f; trust-model blob matches HEAD; global 120s boot budget verified with a clean 316/316 full matrix at default parallelism; stale-sink probe 1-then-2 lines on 8dce39e vs 1-then-1 on the fixed app). Runs: security 54/54, strengthening 28/28, stability 270/270 + 140/140, rollback 2/2, list 316/5, inline OK (127,108 chars). QA-P2A-10 accepted as an informational consequence; AUD-P2A-05 carried to P2-B. P2-A approved; G2 NOT declared; P2-B open; nothing pushed/merged/reset/cleaned/stashed/switched; no QA or coder artifact touched.

## P2-B coder batch - N01 JavaScript execution isolation - 2026-12-02
- Implemented per the binding handoff (docs/remediation/Notebook_Studio_Phase2B_Handoff.md): a long-lived opaque-origin runner iframe (data-nb-js-runner, sandbox="allow-scripts", body level, pre-warmed, offscreen) with a static srcdoc bootstrap carrying CSP `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'`; private MessageChannel handshake (source-validated hello/init/ready) and a narrow port protocol with per-run ids, field validation, caps/truncation and fail-closed boot (10 s), realm-death and detachment handling; executeJavaScript has no host-realm new Function/eval path; host window.nbVars removed (sandbox-owned nbVars + jsVarSnapshot inspector with 1 s on-demand refresh); `sandboxed` badge + isolated-run tooltip on JS cells; helpers gained labeled /__egress + /egress.js harness routes and egressHits()/resetEgressHits(); new tests/phase2b-js-isolation.spec.js (S3-01..S3-12, both origins, both browsers, no skips). Evidence: S3 spec 46/46, P2-A security 54/54, QA strengthening 28/28, full matrix 362/362, stability repeat-each=5 230/230, rollback 2/2, list total 362, inline syntax OK (148,182 chars); negative control on byte-exact 36865c9 (hash-verified 70c1af89) 38 failed / 8 passed with exactly the expected classification (S3-05/S3-11 pre-green) and zero boot timeouts. One spec-side flake fix (prompt-state race in the S3-11 wait), no assertion weakened; one in-scope latent inspector bug fixed (detached empty-state element crashed the second render). App identity: blob 42cfb3c0e7f9156e99b9ae8c866e9d04e4e75c58, SHA-256 665B4E73E8A96540CF694581716423F3D24B5499F5D28020805CCD28840BC029 (191,360 CRLF bytes / 4,859 pairs), LF-normalized c58a32964cad3d0429f04ad64b66895bcf5849e17370f798cbe232f8427e78fc / 186,501 bytes, 4,534 lines; scoped git diff --check clean. Trust model marked P2-B implemented, pending QA/audit; G2 NOT declared; nothing pushed/merged/reset/cleaned/stashed/switched; QA and auditor reports intentionally not created by the coder.

## P2-B pre-QA-review fix batch - runner hang + console.table fidelity - 2026-12-02
- Two findings from the pre-QA review of 1eefb88 addressed in buildJsRunnerSrcdoc's bootstrap (no other refactor): (1) BLOCKING hang — JSON.stringify RETURNS undefined for a toJSON->undefined object, so finish() evaluated rt.length on undefined and the run never posted a result (prompt stuck [*]); now coerced `if (typeof rt !== "string") rt = safeString(rt)` before the 100k truncation, rendering legacy `Out: undefined`. (2) console.table fidelity — restored the handoff/legacy `_String(_JSON_stringify(arg, null, 2))` (the stringify TypeError propagates and fails the cell in both the old and new forms — the throw happens while evaluating the argument, outside any try/catch; the change is spec-literal, not behavioral — see the correction note below and record §7.1). S3-05 extended with two seeded regression cells (toJSON->undefined must render exactly `Out: undefined` with a numeric prompt; console.table(circular) must fail [!] without AFTER-TABLE) and the cumulative error-log expectation recounted to errBefore+4; both cells are legacy-faithful and S3-05 stays pre-green (verified). Test-only wait widening for the documented QA-P2A-04 CDN boot-budget flake class (waitForApp 30s->60s; prompt poll 30s->60s; no assertion changed). Re-run evidence: S3 spec 46/46, P2-A security+strengthening combined 82/82 (41+41), full matrix 362/362, stability repeat-each=5 230/230, rollback 2/2, list total 362, inline syntax OK (148,336 chars); negative control on byte-exact 36865c9 (hash-verified 70c1af89) still 38 failed / 8 passed with S3-05/S3-11 pre-green on both browsers and both origins, zero boot timeouts, S3-09 inside the 120s budget. New app identity: blob c52df8de7aeee8b115af1a909deb19eee0de6ad2, SHA-256 F96EC27A3EE2007B61B5753563393D3FB2C8A92B14D83130A59848FB81DC75C5 (191,514 CRLF bytes / 4,860 pairs), LF-normalized 0d100b640512bd6e4f3a61351fec20386b50668a39f5b8c6a123e20ef493f90b / 186,654 bytes, 4,535 lines; scoped git diff --check clean. New commit on top of 1eefb88 (no amend); G2 NOT declared; nothing pushed/merged/reset/cleaned/stashed/switched; QA and auditor reports intentionally not created by the coder.

## P2-B test-strengthening batch (pre-QA, additive) - S3-13/S3-14/S3-15 - 2026-12-02
- Additive coverage only (no app change; app identity unchanged at c52df8de/F96EC27A): three new per-origin rows in tests/phase2b-js-isolation.spec.js beyond the handoff minimum — S3-13 realm death is fail-closed (a cell reloading the runner mid-run is rejected with `JavaScript sandbox was terminated; reload the page`, no Out: line, [!], no host marker; dead state sticky on re-run; exactly one frame remains, no recreate), S3-14 detached runner is fail-closed (`JavaScript sandbox is unavailable`, [!], no Out: RAN, marker unset, frame count stays 0 across two runs), S3-15 bounded logs/result/vars (200,001-char log dropped with the exact `… output truncated (sandbox limit) …` note and Out: 1 with output < 2000 chars; 100,001-char result renders exactly 100,000 y chars plus the note, counted exactly; 501 nbVars keys render exactly 500 real inspector rows plus the single synthetic `…`/truncated row and a refresh re-renders exactly 501 — no freeze). S3-06 extended with one assertion: the runner frame count stays exactly 1 across tab switches. No death-detection race observed (the §3 stop condition did not trigger). Evidence: S3 spec 58/58 (29 per browser: 14 file + 14 http + S3-12), full matrix 374/374 (187+187), list total 374 in 6 files, stability repeat-each=5 290/290 (first attempt 8 Firefox 60s waitForApp environment timeouts — QA-P2A-04 flake class, wait-only, green on re-run), rollback 2/2, inline syntax OK (148,336 chars, app unchanged). Negative control on byte-exact 36865c9 (hash-verified 70c1af89, banner visible, zero suite-level timeouts): 50 failed / 8 passed — pre-green rows are S3-05 and S3-11 ONLY; the new S3-13/S3-14/S3-15 also fail on the pre-sandbox app. Targeted fix guard on byte-exact 1eefb88 (42cfb3c0 hash-verified): S3-05 fails 4/4 at cell 6 with the prompt stuck [*] (60s poll timeout, no suite hang); a temporary uncommitted diagnostic recorded cell 7's 1eefb88 behavior — the circular-table run ALREADY fails with the propagated error and no AFTER-TABLE, because safeString can never swallow an argument-evaluation throw — so the defect-2 premise was incorrect, the bf4753c `_String(...)` change is spec-literal but semantically a no-op, and S3-05 cell 7 is a regression lock, not a discriminator (no test altered to manufacture a failure; diagnostic deleted after the run). Nothing pushed/merged/reset/cleaned/stashed/switched; G2 NOT declared; QA and auditor reports intentionally not created by the coder.

## P2-B QA remediation batch - QA-P2B-01/02/03/04/07 - 2026-12-02
- Resolved the open findings from docs/audit/Notebook_Studio_Phase2B_QAQC.md (QA review of 6df165b) with the smallest correct changes. QA-P2B-01 (Medium): the runner frame now carries `referrerpolicy="no-referrer"` (only frame-attribute change) so the disclosed self-navigation egress path cannot carry the app URL/local path in a Referer — verified on all four browser×origin combos by the new S3-16 row (harness records the single navigation hit with an EMPTY Referer; a temporary diagnostic confirmed the harness DOES record Referers when no policy suppresses them, so the assertion is not vacuous; the meta-tag contingency was NOT needed). The channel is disclosed precisely in the trust model, the record §2/§8/§9 and handoff §14: when the navigation replaces the frame document (the S3-16 200 target) it issues one outbound request per realm and the load counter then marks the runner dead, while a non-document-replacing response (204/205/abort) still issues the request but leaves the realm alive (one request per navigation attempt — corrected in place per QA-P2B-08), carrying only cell-owned data; `navigate-to` unimplemented, no CSP-only fix; every enumerated subresource mechanism stays CSP-blocked. QA-P2B-02 (Low): the frame's runtime-error messages now carry `kind: 'error'|'rejection'` and the host restores the legacy `Unhandled Promise: ` prefix for rejections (backward-compatible when kind is absent); the legacy filename:lineno snippet is NOT carried (about:srcdoc — host line numbers meaningless), documented; new S3-17 row asserts float-sync logs WITHOUT the prefix and float-reject WITH it (legacy-faithful, pre-green on 36865c9). QA-P2B-03: the §1.1/§6.1 stale figures now explicitly labeled as the earlier 46-test spec. QA-P2B-04: S3-12 strengthened — exactly one `new Function(` call form (inside the builder slice), no `eval(`, no string-form timers, complete CSP meta string asserted. QA-P2B-07: documented residual (host-side mid-run detach leaves the run pending until reload; unreachable from cell code; Phase 3 lifecycle item). QA-P2B-05/06 informational, no code change. Harness: /__egress gained a navigable `?nav=1` 200-HTML variant (a 204 never replaces the frame document, so no load event / realm-death detection could fire on a 204; S3-04 probe semantics unchanged) and `lastEgressReferer()` (reset with the counter). Evidence: S3 spec 66/66 (33 per browser: 16 file + 16 http + S3-12), P2-A security+strengthening 82/82 (41+41), full matrix 382/382 (191+191), list total 382 in 6 files, stability repeat-each=5 330/330 (attempts 1-2 = 329/330, same S3-11 firefox@http wait-class stall, snapshot-verified environmental: cell 0 completed while cell 1's bound click never registered under ~20 concurrent browsers — the QA-P2B-05 class; S3-11 passed 10/10 Firefox in isolation and 198/198 at repeat-each=3 between attempts), rollback 2/2, inline syntax OK (149,248 chars), scoped git diff --check clean. Negative control on byte-exact 36865c9 (hash-verified 70c1af89, banner visible, zero TimeoutErrors): 54 failed / 12 passed — pre-green rows S3-05, S3-11 and S3-17; S3-16 fails fast (~1.3 s) and non-destructively via its parent===window guard. 1eefb88 guard re-checked: S3-05 still fails 4/4 at cell 6 (prompt stuck [*], 60 s poll timeout, no suite hang). New app identity: blob df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63, SHA-256 A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225 (192,430 CRLF bytes / 4,872 pairs), LF-normalized 57c28954cf5e9577dffe3e7691b1e8137ed3d630496f2c657366219cff191941 / 187,558 bytes, 4,547 lines. New commit on top of 99188ce (no amend); nothing pushed/merged/reset/cleaned/stashed/switched; G2 NOT declared; the QA report itself untouched (QA appends re-verification); no auditor report created.

## P2-B doc-only correction batch - QA-P2B-08 wording fix - 2026-12-02
- Doc-only correction (source: QA re-verification of c6b1936, QA-P2B-08): the disclosed self-navigation bound "at most one outbound request per realm (no flood)" was NOT exact for non-document-replacing navigation responses — a 204/205/abort response issues the request but does not replace the frame document and fires no load, so the realm stays alive and a later run can navigate again (QA observed 2 hits across two cells on both browsers, Referer empty on each). The disclosure was replaced everywhere (handoff §14, trust model "P2-B (N01)" paragraph and §4, record §1.2 disclosure row + hardening row ("single disclosed outbound navigation" → "EVERY outbound navigation the frame makes"), §2 item 3, §5 S3-16 line, §8, §9, and this log's QA-remediation entry corrected in place) with the committing-vs-non-committing distinction: a document-replacing navigation issues one outbound request per realm and then fails the runner closed; a non-committing response leaves the realm alive — one request per navigation attempt, each requiring an explicit user Run. No security statement weakened (opaque origin, no host DOM/storage/cookies/app globals, no host execution, no CSP-only fix all kept); no claim of a fix added — the channel remains a disclosed residual. Record §1.1's stale console.table row also corrected (the original safeString(...) could never swallow an argument-evaluation throw; the bf4753c _String(...) change is spec-conformant and behaviourally a no-op; S3-05 cell 7 is a regression lock, not a discriminator — cell 6 is the sole discriminator) and a new §1.3 records this resolution. S3-16's title/comment now name the COMMITTING case and point at QA-P2B-08 (assertions and the 200 nav target unchanged); handoff §14 notes the addendum amendment. The application is byte-identical: blob df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63 unchanged; S3-16 green 4/4 on both browsers and origins; list total unchanged (382 tests in 6 files); scoped git diff --check clean. Doc-only commit on top of 23733c9 (no amend); nothing pushed/merged/reset/cleaned/stashed/switched; G2 NOT declared; the QA report untouched (QA owns §15); no auditor report created.

## P2-B auditor-findings remediation batch - AUD-P2B-01..06 - 2026-12-02
- Resolved the findings from docs/audit/Notebook_Studio_Phase2B_Auditor_Decision.md §5 (independent P2-B decision a61ee02: APPROVE WITH FINDINGS; Gate G2 DECLARED). AUD-P2B-01 (docs): the trust-model status line now reads "P2-B implemented; independent QA PASS; independent auditor decision recorded and Gate G2 declared for the committed Chromium + Firefox matrix"; the coverage string is S3-01..S3-17 (66 tests - 33 per browser) and the "G2 is not declared" sentence is replaced by the accurate scoped statement (G2 declared for the committed matrix, no claim outside it); the record §1 register line notes the current S3-01..S3-17 inventory while keeping the historical "per handoff §9" context. AUD-P2B-02 (test-only, one assertion): S3-12 now bans the bare `Function(` constructor form - every `Function(` occurrence must be part of a `new Function(` and there is exactly one (the sandbox bootstrap); non-vacuity proven on TEMP COPIES via NB_APP_PATH with the repo blob re-verified after each run: a bare `Function('return 1')()` mutant FAILS on the new assertion, a second `new Function(` mutant FAILS on the existing one-index assertion, an `eval('1')` mutant FAILS on the existing eval ban; green on the real app. AUD-P2B-03 (docs): record §6.1 now records the auditor's expectNone noise sub-class (Firefox CDN network-noise strings after isolation assertions passed, zero value mismatches, no allowlist change per QA-P2A-07, CDN-health preflight a future improvement) and the §6 stability row is labeled a clean-run figure (attempts 1-2 = 329/330 and 320/330 wait/noise-only; attempt 3 = 330/330). AUD-P2B-04 (docs): the second cell-reachable pending-run vector (a cell patching Promise.prototype.then keeps its own and later runs at [*] until reload) is now named in record §9 and trust model §4, inside the disclosed in-realm interference residual; host responsive, no host fallback, other languages work, reload restores; Phase 3 lifecycle/timeout item, no fix claimed. AUD-P2B-05 (docs): the referrerpolicy no-Referer claim is explicitly scoped to the committed Chromium + Firefox matrix; the supplementary WebKit 27.2 run passed every isolation boundary but did not honor referrerpolicy for sandbox self-navigation (app URL as Referer) and degraded a floating throw to "Script error." - recorded as entry prerequisites if WebKit ever joins the matrix, not claims of coverage. AUD-P2B-06: QA-owned (duplicate QA §15.1 heading; QA renumbers and appends §16) - no action by the coder. Record §1.4 added (one row per finding); record §10 updated (G2 declared by the auditor, not the coder). Application byte-identical: blob df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63 unchanged (verified after every mutation run); P2-B spec 66/66; list total 382 in 6 files; inline syntax OK; scoped git diff --check clean. New commit on top of a61ee02 (no amend); nothing pushed/merged/reset/cleaned/stashed/switched; the auditor decision and QA report untouched; QA re-verifies, then the auditor amends its decision.

## P3-A coder batch - N06 deterministic attribution and cell lifecycle - 2026-12-03
- Implemented per docs/remediation/Notebook_Studio_Phase3_Handoff.md §4: transient per-cell __runGen/__runState/__runNotebookId/__runSource (allowlist persistence unchanged; nothing new stored/exported); promptTextFor renders durable [*]/[!]; createOutputContext takes an ownership predicate and exposes outputEl; runCell allocates a generation, records notebook/source, sets durable running state and returns an outcome; commitRun drops superseded/view-changed/edited completions, increments the global counter only for a committed current success, logs a failure once, replays blocks into the live output element only after a real structural rerender, and saves/refreshes the inspector only on commit; renderCells tears down the previous CodeMirror wrapper and change handler and renders running/failed state without a stale time badge; per-cell Clear Output and Clear All invalidate in-flight runs without touching the global counter. No formatting/storage/export/Studio-Bus/P2-B-runner change.
- tests/phase3-determinism.spec.js: S4-01..S4-06 (seven rows incl. S4-04a/b) on file:// + loopback HTTP, Chromium + Firefox, fresh contexts, synthetic storage, trackErrors(...).expectNone(). Rows that invalidate a pending run use a sandbox release gate (pending cell waits for __p3aRelease; the follow-up cell sets it and waits for __p3aDone) so the stale completion is processed strictly before the follow-up result; the three rows that must overlap a run use a 4 s cell. No fixed sleeps, no .skip/.only, no assertion weakened; S4-01 keeps the forced real click for the pulsing run button.
- Evidence: P3-A matrix 28/28 (14 Chromium + 14 Firefox); negative control on the byte-exact pre-P3 app (blob df4aeb87..., %TEMP% copy, hash-verified, NB_APP_PATH banner in every worker) 28/28 failed with the expected per-row symptoms (S4-01 [2]; S4-02 60 s prompt poll on the re-rendered cell; S4-03/04a/04b/06 counter leak [2]; S4-05 OLD committed at [1]) and was re-run after the fixture determinism change with the identical result; P2-B 66/66; P2-A 82/82; full matrix 410/410 on attempt 3 (attempt 1 401/410 with 9 Firefox 60 s waitForSelector boot timeouts, attempt 2 400/410 with 10 of the same class, zero assertion failures; timeouts not counted as passes); stability repeat-each=5 140/140 clean; rollback 2/2; list 410 tests in 7 files; inline syntax OK (156,663 chars); spec parse and scoped git diff --check clean.
- Pre-QA regression found by the matrix and fixed: commitRun compared ctx.outputEl before the context exposed it, so every commit replayed through renderOutputBlocks(..., false) and live HTML previews degraded to the restore placeholder (first attempt P2-B 62/66, P2-A 62/82, full 386/410). Fix is the single exposed field; the chain above is the post-fix rerun. Record §1.3.1.
- Stability then exposed a fixture timing assumption (not an app race): with an 800 ms cell, a delayed switch/delete could land after a legitimate commit, so the next run was [2]. Fixed test-side only via the release gate plus the 4 s window; assertions unchanged. Record §1.5.1.
- App identity: blob 2c130ab9264c6435bb6a6bbec12960d636d62e7e; SHA-256 EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285 (199,845 CRLF bytes / 5,024 pairs / 5,025 lines). G3 NOT declared; QA QC and the auditor decision are independent; QA/auditor reports not created by the coder; nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-A QA remediation batch - QA-P3A-01/02/03 - 2026-12-03
- Resolved the findings from docs/audit/Notebook_Studio_Phase3_QAQC.md (independent review of bdf1d13: PASS WITH FINDINGS; no application defect; G3 not declared). QA-P3A-01 (Medium, test-side): S4-01 could false-pass the parallel negative control because its assertion could sample the ~0.8 s gap between the two pre-fix commits (QA observed 27/28; a targeted repeat failed 6/6). Fix: S4-01 now seeds a TWO_RUNS_BARRIER cell that returns only after both sandbox executions finished (nbVars.__p3aRuns reaches 2), so its result is posted after both run results and the host has processed both completions; the original [1]/one-Out assertions are unchanged, and the barrier additionally asserts the next count [2]. QA-P3A-02 (Low, docs): baseline line count corrected to 4,873 (4,872 CRLF pairs plus the unterminated final line); the LF-form size is clarified as 187,558 UTF-8 bytes, and CRLF expansion reproduces 192,430 bytes / SHA A5CE0B98...; both the 27/28 pre-remediation observation and the post-fix 28/28 are recorded. QA-P3A-03 (Informational): stability is recorded as attempt-level (attempt 1 124/140: 10 Firefox 60 s boot timeouts + 6 font-CDN expectNone noise, zero assertion/counter failures; attempt 2 and the final run 140/140). Post-remediation evidence (app blob unchanged 2c130ab9264c6435bb6a6bbec12960d636d62e7e): S4-01 4/4; matrix 28/28; negative control 28/28 failed (S4-01 4/4 at [2]); stability 140/140; full matrix 410/410; rollback 2/2; list 410 tests in 7 files; inline syntax 156,663 chars; spec parse and scoped git diff --check clean. QA report remains owned by QA; nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-B coder batch - serialized Pyodide queue, sink ownership, inspector sequence - 2026-12-03
- Implemented per the binding addendum (docs/remediation/Notebook_Studio_Phase3_Handoff.md §13, committed 2613749): one pyodideQueue/runPyodideExclusive chain serializes cell runs, inspector snapshots and micropip installs (a failed task is attached to both outcomes so it cannot wedge the chain); executePython runs its whole loader/loadPackage/user-code/figure-capture sequence as one queued task with activeOutputSink assigned after the loader and cleared in finally, so a loader failure leaves no sink; updateVariableInspector queues its snapshot and uses a monotonic inspectorSeq plus drawer/body guards so only the newest refresh renders; installPyPackage queues getPyodide/loadPackage/pyimport/install. No new persisted state, storage key, schema, export, Studio Bus, worker or dependency; P3-A runCell/commitRun and the P2-B runner are unchanged.
- tests/phase3-b-pyodide-queue.spec.js: S4-07..S4-11 per the addendum plus additive S4-12 (installer) on file:// + loopback HTTP and Chromium + Firefox, fresh contexts, trackErrors(...).expectNone(). A labeled API-boundary double (helpers installPyodideQueueDouble + pyQueueLog; the existing installPyodideDouble is unchanged) records ordered START/END markers and delays per code tag; S4-11 uses a MutationObserver render log plus snapshot completion timestamps so the stale overwrite is identified causally without a fixed sleep. S4-08 requires three snapshot completions (open + manual refresh + post-commit auto) so a lost refresh click cannot make the purity assertion vacuous.
- Evidence: P3-B matrix 24/24 (12 Chromium, 12 Firefox; 12 file, 12 http); negative control on the byte-exact P3-A app (blob 2c130ab9..., %TEMP% copy hash-verified, NB_APP_PATH) 20 failed / 4 passed — S4-07/08/09/11/12 fail on every combo and S4-10 (loader-failure lock) is pre-green on all four; P3-A 28/28; P2-B 66/66; P2-A 82/82; stability repeat-each=5 120/120; full matrix 434/434 (217 per browser); rollback 2/2; list 434 tests in 8 files; inline syntax OK (158,284 chars); spec parse and scoped git diff --check clean.
- Test determinism hardening during the batch (no assertion weakened): the first stability attempt was 119/120 with one S4-07 waitForRuns timeout (only one run logged; targeted 30-repeat clean). S4-07 now waits for A's [*] before clicking B (settling the layout) and asserts B left [ ] so a lost click fails immediately while the 700 ms overlap is preserved; S4-09's second-run [*] observation (which could sample after B committed at [2]) became "left [ ]"; S4-08 gained the three-snapshot completion guard. Record §2.6.1.
- App identity: blob cbccf97a2c905f1416f4690f27a118935d64edd3; SHA-256 A0CFB4C6097A94F6E3BC46EE7DB34858BD9D620E4D7EB74D8AFB1079241031AF (201,464 CRLF bytes / 5,058 pairs / 5,059 lines). G3 NOT declared; QA QC and the auditor decision are independent; QA/auditor reports not created by the coder; nothing pushed, merged, reset, cleaned, stashed or switched. AUD-P3A-01 (switch-back policy) and AUD-P3A-02 (shared side effects) are recorded as explicit P3-B/P3-D/P3-E policy in handoff §13.6.

## P3-B QA remediation batch - QA-P3B-01/02/03 - 2026-12-03
- Resolved the findings from docs/audit/Notebook_Studio_Phase3B_QAQC.md (independent review of e76840c: PASS WITH FINDINGS; no application defect; G3 not declared). QA-P3B-01 (Medium, test-side): S4-07 could false-pass the pre-P3-B negative control when the second click missed the 700 ms overlap (QA observed 19/5 once; a 900 ms late-click probe reproduced sequential execution with exact outputs). Fix: S4-07/08/09/12 use 3 s first-run delays and record the click time in the page, asserting it precedes the first run's END; a missed overlap now fails instead of passing, while the fixed-app assertions are unchanged. QA-P3B-02 (Low, docs): the control is recorded attempt-level (19/5 once, 20/4 otherwise; targeted S4-07 20/20 failed) and the post-remediation result is 20/4 on two consecutive runs. QA-P3B-03 (Low, tests): S4-11 now also asserts the exact rendered inspector row set (['BARRIERVAR']), satisfying the addendum's row-count requirement. Post-remediation evidence (app blob unchanged cbccf97a2c905f1416f4690f27a118935d64edd3): matrix 24/24; control 20 failed / 4 passed twice; stability repeat-each=5 120/120; full matrix 434/434; rollback 2/2; list 434 tests in 8 files; inline syntax OK (158,284 chars); spec parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched; QA/auditor reports remain theirs.

## P3-B QA remediation follow-up - QA-P3B-03/04/05 - 2026-12-03
- QA re-verification of 057b1db confirmed QA-P3B-01/02 closed but found QA-P3B-03 still open: the exact-row assertion had been landed on S4-08, not S4-11, and S4-11 did not isolate the inspectorSeq guard (a queue-only mutant still passed). Fix: S4-11 now asserts ['BARRIERVAR'] as the exact rendered row set and that OLDVAR/NEWVAR never appear anywhere in the MutationObserver render log; S4-08 keeps its own equivalent assertion. Non-vacuity: removing the inspectorSeq guard from a temporary app copy (NB_APP_PATH; repo blob untouched) makes S4-11 fail 2/2 on those never-rendered assertions, while the clean app stays green. QA-P3B-04 (docs: the misplaced assertion) and QA-P3B-05 (test sensitivity) are closed by this change and the record wording is corrected.
- Post-remediation evidence (app blob unchanged cbccf97a2c905f1416f4690f27a118935d64edd3): P3-B matrix 24/24; negative control 20 failed / 4 passed on two consecutive runs (S4-10 only pre-green lock); stability repeat-each=5 120/120; full matrix 434/434 at --workers=4 (two default-parallelism attempts hit a mass CodeMirror boot-timeout stall with no P3-B assertion failure; timeouts were not counted as passes); rollback 2/2; list 434 tests in 8 files; inline syntax OK (158,284 chars); spec parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-B auditor-findings remediation batch - AUD-P3B-01 - 2026-12-03
- Resolved the only actionable finding in docs/audit/Notebook_Studio_Phase3B_Auditor_Decision.md (c5b3f51: P3-B APPROVED WITH FINDINGS; G3 not declared; QA-P3B-01..05 closed; independent evidence 24/24, control 20/4 twice, P3-A 28/28, P2-B 66/66, P2-A 82/82, full 434/434 at 4 workers, stability 120/120, rollback 2/2, list 434/8, de-queued mutant S4-07/12 8/8 failed, no-seq-guard and duplicate-row mutants S4-11 4/4 failed). AUD-P3B-01 (Low, test-side): S4-08's click barrier only required the refresh click before the run END, while the manual snapshot emits its marker 200 ms after the click; a click in the final 200 ms could satisfy the barrier but miss the pre-P3-B sink window. Fix: assert refreshAt + 250 < endRun.t, so the marker emission would fall inside the run window on the pre-P3-B app; the fixed-app assertions are unchanged. Post-remediation evidence (app blob unchanged cbccf97a2c905f1416f4690f27a118935d64edd3): S4-08 4/4; matrix 24/24; negative control 20 failed / 4 passed (S4-10 only pre-green); stability repeat-each=5 120/120; full matrix 434/434 at --workers=4; rollback 2/2; list 434 tests in 8 files; inline syntax OK (158,284 chars); spec parse and scoped git diff --check clean. AUD-P3B-02/03 remain documented non-coverage/residuals (labeled Pyodide double; no cancellation/timeout, P3-E). Nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-C coder batch - run-all snapshot, truthful failure/cancel policy, Shift+F5 - 2026-12-03
- Implemented per the binding addendum (docs/remediation/Notebook_Studio_Phase3_Handoff.md §14, committed 3403f82): runAllCells captures notebookId + nb.cells.slice() and never iterates the live array; it uses runCell outcomes, skips cells deleted/vanished before their turn, increments completed/failed/skipped, stops with stopped=notebook-changed when the active notebook changes, and continues after failures. Truthful summaries: All T cells executed! / F of T cells failed / Run all cancelled after C of T cells / Run all stopped: notebook changed / C of T cells executed (S skipped). While active, #btnRunAll becomes Stop (title Stop after the current cell); Shift+F5 cancels only while a batch is active (preventDefault), and the label/title are restored in finally. JSON/YAML/Markdown keep their rendered error/raw source, then throw an error marked __rendered; commitRun skips re-appending it, sets [!] and logs exactly once. No change to the P3-A generation guard, the P3-B Pyodide queue, storage/schema/exports/Bus/P2-B runner or successful-cell formatting.
- tests/phase3-c-run-all.spec.js S4-13..S4-19 on file:// + loopback HTTP and Chromium + Firefox, fresh contexts, trackErrors(...).expectNone(), no fixed test sleeps: order/success, continue-on-failure summary, deletion skip without index shifting, notebook-switch stop, Stop-control cancel, JSON/YAML/Markdown failure propagation (S4-18 removes the CDN DOMPurify global, labeled), and Shift+F5 cancel. S4-13 is a baseline lock but still fails the pre-P3-C app because the legacy success toast lacks a count.
- Evidence: P3-C matrix 28/28 (14 Chromium, 14 Firefox; 14 file, 14 http); negative control on the byte-exact P3-B app (blob cbccf97a..., %TEMP% copy hash-verified 196,406 LF bytes, NB_APP_PATH) 28/28 failed; P3-A 28/28; P3-B 24/24; P2-B 66/66; P2-A 82/82; stability repeat-each=5 140/140 (clean rerun; attempt 1 had one Firefox page.goto 60 s boot timeout under concurrent agent load); full matrix 462/462 at --workers=4 (attempt 3; attempt 1 had one Playwright download-artifact ENOENT in Phase 1, attempt 2 had two Phase 1 persistence timing flakes while QA/auditor browsers ran concurrently; no P3-C failure, both pass in isolation/quiet rerun); rollback 2/2; list 462 tests in 9 files; inline syntax OK (162,038 chars); spec parse and scoped git diff --check clean.
- App identity: blob 1ac6fd30a37f003dc9231433c1147ec84534436d; SHA-256 5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8 (205,218 CRLF bytes / 5,152 pairs / 5,153 lines). User-visible change: run-all summaries and per-cell [!] for invalid JSON/YAML/Markdown (documented in record §3.3). G3 NOT declared; QA QC and the auditor decision are independent; QA/auditor reports not created by the coder; nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-C QA remediation batch - QA-P3C-01/02/03 - 2026-12-03
- Resolved the findings from docs/audit/Notebook_Studio_Phase3C_QAQC.md (independent review of 97d8753: PASS WITH FINDINGS; no application defect; G3 not declared). QA-P3C-01 (Low, test completeness): S4-18 used toContain only, so a duplicate-append mutant passed. S4-18 now asserts exactly one .output-line.output-error per failing JSON/YAML/Markdown cell in addition to the message text; the duplicate-append mutant fails 4/4 (Expected 1 / Received 2). QA-P3C-02 (Low, evidence/environment): the CDN socket-noise attempt history (27/28 attempts with all behavioral assertions passed; clean reruns and the full matrix green) is recorded; noise/timeouts are never counted as passes. QA-P3C-03 (Informational): S4-17 now asserts the Stop label/title while active and Run All restored after the summary; S4-19 asserts that idle Shift+F5 is a no-op. Post-remediation evidence (app blob unchanged 1ac6fd30a37f003dc9231433c1147ec84534436d): matrix 28/28; negative control 28/28 failed; duplicate mutant S4-18 4/4 failed; stability repeat-each=5 140/140; full matrix 462/462 at --workers=4; rollback 2/2; list 462 tests in 9 files; inline syntax OK (162,038 chars); spec parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-C QA remediation follow-up - QA-P3C-03 closure - 2026-12-03
- QA's closure pass on 583a63e confirmed QA-P3C-01/02 closed but left QA-P3C-03 partially open: the idle Shift+F5 assertion only checked prompts, and a guard-removed mutant still passed because its idle keydown called preventDefault. Fix: S4-19 now dispatches synthetic keydown events and asserts defaultPrevented === true while a batch is active and false when idle, plus unchanged prompts. Non-vacuity: the guard-removed mutant (idle key committed without the runAllState check) fails S4-19 4/4 (expected false / received true). Post-remediation evidence (app blob unchanged 1ac6fd30a37f003dc9231433c1147ec84534436d): S4-19 4/4; matrix 28/28; negative control 28/28 failed; stability repeat-each=5 140/140; full matrix 462/462 at --workers=4; rollback 2/2; list 462 tests in 9 files; inline syntax OK (162,038 chars); spec parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-C auditor-findings remediation batch - AUD-P3C-01/02 - 2026-12-03
- Resolved the findings in docs/audit/Notebook_Studio_Phase3C_Auditor_Decision.md (f215900: P3-C APPROVED WITH FINDINGS; G3 not declared; QA-P3C-01/02/03 closed; independent evidence 28/28, control 28/28 failed, P3-A 28/28, P3-B 24/24, P2-B 66/66, P2-A 82/82, full 462/462 at 4 workers, stability 140/140, rollback 2/2, list 462/9, and the live-array/false-success/cancel/duplicate/idle mutants all caught). AUD-P3C-01 (Low, test completeness): S4-18 did not read the Error Log, so a mutant that re-added an executor logError passed; S4-18 now asserts the Error Log count increases by exactly 3 (one per failing cell) and the double-log mutant fails 4/4 (Expected 3 / Received 4; logError coalesces the duplicate but the count still exposes it). AUD-P3C-02 (Informational, docs): record §3.3 now states precisely that the cell-output error text is unchanged while the Error Log entries carry the executor prefix (e.g. JSON Parse Error:) and the MARKDOWN source case. Post-remediation evidence (app blob unchanged 1ac6fd30a37f003dc9231433c1147ec84534436d): S4-18 4/4; matrix 28/28; negative control 28/28 failed; stability 140/140; full matrix 462/462 at --workers=4; rollback 2/2; list 462 tests in 9 files; inline syntax OK (162,038 chars); spec parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-D coder batch - teardown and 50-cycle retention - 2026-12-03
- Implemented per the binding addendum (docs/remediation/Notebook_Studio_Phase3_Handoff.md §15, committed 9d6b6ec): disposeCellInstance is the single disposal path (off('change'), editor.toTextArea() as the documented best-effort call, wrapper removal, preview teardown, all refs nulled) and renderCells uses it before clearing the map. disposeOutput blanks every preview iframe srcdoc and then clears the host; it is used on run start, per-cell Clear Output, Clear All and instance disposal. Markdown editing visibility is modelled: executeMarkdown sets isEditingMd=false on success, the rendered view's dblclick sets it true, and renderCells hides .cell-editor-wrap for a restored Markdown output when isEditingMd !== true. No change to P3-A/B/C semantics, storage/schema/exports/Bus, the single runner frame or the Studio Bus BroadcastChannel (both measured at exactly one).
- tests/phase3-d-retention.spec.js S4-20..S4-25 on file:// + loopback HTTP and Chromium + Firefox, fresh contexts, trackErrors(...).expectNone(), no fixed test sleeps, real 50-cycle UI operations. Harness instrumentation only: init-script global listener/BroadcastChannel counters and post-boot CodeMirror constructor/toTextArea wrappers; retentionSnapshot exposes live editor DOM, runner frame and cell iframe counts.
- Evidence: P3-D matrix 24/24 (12 Chromium, 12 Firefox; 12 file, 12 http); negative control on the byte-exact P3-C app (blob 1ac6fd30..., %TEMP% copy hash-verified, NB_APP_PATH) 12 failed / 12 passed — S4-20/S4-24/S4-25 fail on every combo, S4-21/S4-22/S4-23 are documented pre-green bounds/locks; P3-A 28/28; P3-B 24/24; P3-C 28/28; P2-B 66/66; P2-A 82/82; stability repeat-each=5 120/120; full matrix 486/486 at --workers=4; rollback 2/2; list 486 tests in 10 files; inline syntax OK (163,617 chars); spec/helpers parse and scoped git diff --check clean.
- App identity: blob fb6a3610690c3a1a384378d1e52066f524542676; SHA-256 2D1D95DEEF3F81286B0F979178AAA4BEE6F04C49663C3172A60B6D307D437637 (206,797 CRLF bytes / 5,193 pairs / 5,194 lines). Implementation note (handoff §15.2 clarified): this app creates editors on a div, so CodeMirror's toTextArea is a no-op; the effective teardown is the change-handler detach, wrapper removal and reference nulling, and the test counter proves the disposal path runs. G3 NOT declared; QA QC and auditor decision are independent; QA/auditor reports not created by the coder; nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-D QA remediation batch - QA-P3D-01..05 - 2026-12-03
- Resolved the findings in docs/audit/Notebook_Studio_Phase3D_QAQC.md (independent review of 51065de: PASS WITH FINDINGS; no application defect; G3 not declared). QA-P3D-01 (Low, test validity): the toTextArea counter was harness-created; CodeMirror 5 has no usable toTextArea for div-created editors, so the app call was a caught TypeError and a behaviorally identical mutant failed 8 rows. Fix: removed the call and the counter; the harness now installs a CodeMirror property hook before page scripts (lazy wrap on first read), tracks every editor including the boot render and its on/off change handlers, and the rows assert wrapper connectivity plus stale-handler counts. QA-P3D-02 (Low): S4-24 asserts the deleted editors' wrappers are disconnected and their change handlers detached, not a disposal-call count. QA-P3D-03 (Low, evidence limits): the 50-cycle result is DOM/wrapper/handler/global-listener accounting, not heap/GC proof; reference nulling is code-reviewed and not directly observable. Mutants: removing off('change') is caught (S4-20/24, 150 stale handlers); removing the Markdown hide is caught (S4-25); making disposeOutput a no-op is caught (S4-21); removing only the explicit wrapper-removal line or only the reference nulling survives and is documented (renderCells clears the container, which disconnects wrappers; the explicit removal is defensive). QA-P3D-04/05 informational, documented. The negative control is corrected to 4 failed / 20 passed (S4-25 only; S4-20/21/22/23/24 are pre-green bounds because P3-A's seed already detached handlers and removed wrappers).
- Post-remediation evidence (final app blob 408e111399ee7709903c1a80013f4a22540bfe49; the QA-reviewed pre-remediation build was fb6a3610...): matrix 24/24; negative control 4 failed / 20 passed; stability repeat-each=5 120/120; full matrix 486/486 at --workers=4; rollback 2/2; list 486 tests in 10 files; inline syntax OK (163,523 chars); spec/helpers parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-D auditor-findings remediation batch - AUD-P3D-01/02 - 2026-12-03
- Resolved the findings in docs/audit/Notebook_Studio_Phase3D_Auditor_Decision.md (343d04c: P3-D APPROVED WITH FINDINGS; G3 not declared; QA-P3D-01..05 closed). AUD-P3D-01 (Low, application edge): the Markdown-hide condition fired for any outputModel, so a failed/empty Markdown output (no .markdown-rendered-view to double-click) lost its only editor on rerender. Fix: hide the editor only when the output model contains a markdown block; S4-25b asserts a failed Markdown output keeps the editor visible across a rerender, and the over-broad-hide mutant fails S4-25b 4/4. AUD-P3D-02 (Informational, docs): corrected the G3-21/S4-20/S4-24 wording in the handoff, record §4.5/§4.7 and the spec header; the historical cycle-log P3-D entry's toTextArea/post-boot wording is superseded by the QA-remediation entry. Post-remediation evidence (final app blob 43b84e3a53026fa7c7b598312a590eae3b2038a0; prior builds fb6a3610... and 408e1113...): matrix 28/28; negative control 4 failed / 24 passed (S4-25 only; S4-25b is pre-green because the P3-C app never hides the editor); stability repeat-each=5 140/140; full matrix 490/490 at --workers=4; rollback 2/2; list 490 tests in 10 files; inline syntax OK (163,787 chars); spec parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-E coder batch - SQL scope/reset/row cap, runtime timeouts, documented limits - 2026-12-03
- Implemented per the binding addendum (docs/remediation/Notebook_Studio_Phase3_Handoff.md §16, committed 5d98caa): SQL_ROW_LIMIT=500 renders at most 500 rows per result with the exact note '… N more rows not shown (limit 500)' while the query still executes fully; resetSqlDatabase closes the app-wide DB, nulls sqlJsDb/sqlJsInitPromise and is exposed as the palette command Reset SQL Database; a host-side 10 s JS run timeout removes the pending entry, rejects with 'JavaScript execution timed out; reload the page' and marks the realm dead so later runs get 'JavaScript sandbox was terminated; reload the page' (the single frame is not recreated); the Pyodide loader is bounded at 30 s with a banner/log, promise reset for retry and 'Pyodide load timed out; reload the page'. Documented limits: a synchronous JS infinite loop blocks the shared renderer thread (no worker), db.exec is synchronous, and a pending Python run is not cancellable.
- tests/phase3-e-runtime-limits.spec.js S4-26..S4-30 on file:// + loopback HTTP and Chromium + Firefox, fresh contexts, trackErrors(...).expectNone(), no fixed sleeps. SQL uses the labeled sql.js double extended with scope/rows/close (backward compatible); the Pyodide double gained hangFirstLoad/hang; timeout rows use Playwright's page clock to fast-forward the host timers.
- Evidence: P3-E matrix 20/20 (10 Chromium, 10 Firefox; 10 file, 10 http); negative control on the byte-exact P3-D app (blob 43b84e3a..., %TEMP% copy hash-verified, NB_APP_PATH) 16 failed / 4 passed — S4-26/27/28/29 fail on every combo and S4-30 is the documented lock; P3-A 28/28; P3-B 24/24; P3-C 28/28; P3-D 28/28; P2-B 66/66; P2-A 82/82; stability repeat-each=5 100/100; full matrix 510/510 at --workers=4; rollback 2/2; list 510 tests in 11 files; inline syntax OK (166,968 chars); spec/helpers parse and scoped git diff --check clean.
- App identity: blob e65a6cc6b22c76dbf66ed1653b799cf4a6688202; SHA-256 11340BA739B8DA9D43A7A6878EE699EBDE65AA848DF5775AFE046F1AFA35C3F3 (210,152 CRLF bytes / 5,269 pairs / 5,270 lines). G3 NOT declared; QA QC and the auditor decision are independent; QA/auditor reports not created by the coder; nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-D residual remediation + P3-E QA doc fix - 2026-12-03
- QA's AUD-P3D closure found that an empty successful-Markdown rerender still hid the editor (the empty view exists but the wording promised failed/empty keeps the editing affordance) and two stale doc lines. Fix: renderCells hides the editor only when the output model contains a markdown block AND the source is non-empty; S4-25c covers the empty-source path (empty view present, editor visible before/after a rerender), and the no-source-gate mutant fails S4-25c 4/4. Doc fixes: handoff S4-20 "instrumentation installed before page scripts"; record section 4.8 mutant rows corrected to S4-20/S4-22/S4-24 (150/150/2 stale handlers); P3-E QA-P3E-02 corrected handoff section 16.3's pre-remediation control blob to 43b84e3a; the timeout logging wording now says the timer records a System entry and the failed run adds its normal cell entry (QA-P3E-01).
- Post-remediation evidence (final app blob 511778be5308db66320b0b2dc98784a6daf71412, P3-E plus the P3-D empty-source fix): P3-D matrix 32/32; negative control 4 failed / 28 passed (S4-25 only; S4-25b/25c pre-green); stability repeat-each=5 160/160; full matrix 514/514 at --workers=4 (clean rerun; one prior attempt had four Firefox fonts.gstatic.com CORS expectNone-noise rows while P3-E QA ran concurrently); rollback 2/2; list 514 tests in 11 files; inline syntax OK (167,058 chars); spec parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-F coder batch - static guards, documentation, final evidence package - 2026-12-03
- Implemented per the binding addendum (docs/remediation/Notebook_Studio_Phase3_Handoff.md §17, committed 007f7f0) with no application change: tests/phase3-f-static-guards.spec.js (origin-independent) S4-31 source invariants (disposal before clear, disposeOutput on every clear path, generation/ownership/__rendered commit-gate markers, run-all snapshot and exact summaries, one Pyodide queue, 10 s JS / 30 s Pyodide / 500-row SQL constants, Reset SQL Database, Markdown source gate, exactly one runner-frame marker and one BroadcastChannel, no window.__nb hooks/skip/only), S4-32 Phase 3 spec hygiene (no .skip/.only/fixme/waitForTimeout), S4-33 docs/identity consistency (computed CRLF SHA-256 and git blob hash plus byte count present in the record; trust model Phase 3 section and G3 status; handoff addenda present). The trust model is updated to the Phase 3 baseline with the P3-E bounds and documented limits; record §6 holds the final evidence and G3 evidence map.
- Evidence: P3-F static guards 6/6 (3 rows x Chromium + Firefox); P3-A 28/28; P3-B 24/24; P3-C 28/28; P3-D 32/32; P3-E 20/20; P2-B 66/66; P2-A 82/82; full matrix 520/520 at --workers=4; stability repeat-each=5 30/30; rollback 2/2; list 520 tests in 12 files; inline syntax OK (167,058 chars); spec parse and scoped git diff --check clean.
- App identity unchanged: blob 511778be5308db66320b0b2dc98784a6daf71412; SHA-256 1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6 (210,242 CRLF bytes / 5,270 pairs / 5,271 lines). G3 remains undeclared; the independent auditor decides P3-F and G3. QA QC and the auditor are independent; their reports are not created by the coder; nothing pushed, merged, reset, cleaned, stashed or switched.

## P3-F QA remediation batch - QA-P3F-01/02/03 - 2026-12-03
- Resolved the findings in docs/audit/Notebook_Studio_Phase3F_QAQC.md (independent review of 29bb72a: PASS WITH FINDINGS; no app change). QA-P3F-01 (Low, guard strength): S4-31 now asserts createOutputContext(outputEl, inst, isLive), all five run-all summary strings (success/failure/cancel/notebook-changed/skipped) and checks the commit-gate and disposal markers inside function windows rather than only as global substrings. QA-P3F-02 (Low, docs identity): S4-33 now pins the CRLF-pair and line counts, each trust-model Phase 3 coverage marker, and the undeclared-G3 status in the record/trust model. QA-P3F-03 (Informational, hygiene): the spec-hygiene scan now includes phase3-f-static-guards.spec.js itself by building the forbidden literals dynamically, so it no longer excludes its own file. Post-remediation evidence (app unchanged, blob 511778be5308db66320b0b2dc98784a6daf71412): static guards 6/6; full matrix 520/520 at --workers=4; stability repeat-each=5 30/30; rollback 2/2; list 520 tests in 12 files; inline syntax OK (167,058 chars); spec/helpers parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched.

## Gate G3 declaration + docs alignment - 2026-12-03
- Independent auditor decision 7399ffe: P3-F APPROVE WITH FINDINGS; **Gate G3 DECLARED** for the committed Chromium + Firefox (file:// + loopback HTTP) matrix on the frozen app blob 511778be5308db66320b0b2dc98784a6daf71412, with the decision's scope limits (no heap/GC-level retention proof, no CPU/memory cap, no interruption of a synchronous JS loop, no Python/SQL cancellation or hard timeout, no per-notebook Python/SQL isolation, real Pyodide/matplotlib/sql.js and WebKit outside, native pickers/CDN-denied operation outside; shared app-wide state and stale side effects documented; switch-away-and-back identity-based; late Pyodide loader success possible). The auditor's requested docs/test follow-up is applied: record section 6.8 and the trust model status/Phase 3 section now record the declaration, and S4-33 anchors the declaration document (Gate G3: DECLARED plus the final blob/SHA) instead of the pre-declaration wording. No application change. Final evidence: static guards 6/6; full matrix 520/520 at --workers=4; stability repeat-each=5 30/30; list 520 tests in 12 files; inline syntax OK (167,058 chars); spec parse and scoped git diff --check clean. Nothing pushed, merged, reset, cleaned, stashed or switched.

## Phase 4 handoff - 2026-12-03
- Phase 3 pushed: 9b1e28c..b2883f5 wp/phase1 -> wp/phase1; Gate G3 declared by the independent auditor (7399ffe) for the committed Chromium + Firefox (file:// + loopback HTTP) matrix on frozen app blob 511778be5308db66320b0b2dc98784a6daf71412; documentation alignment b2883f5 is the Phase 4 baseline. Wrote docs/remediation/Notebook_Studio_Phase4_Handoff.md as the binding Phase 4 / Gate G4 specification: locked .nb document format v1 (additive format/formatVersion; workspace schemaVersion stays 1), Jupyter nbformat 4.4 mapping with vendored-schema validation and explicit polyglot limits, adaptive Markdown fences with exact code-text extraction and documented .md lossiness, Studio Bus v2 (schemaVersion 2, unique id, sender/target, language normalization, 100k-char limit, ack-gated truthful status, durable at-most-once claim/dedupe, 10-min message expiry / 7-day processed TTL, one new documented key gemini_studio_bus_state_v2, unchanged channel/queue key/array shape), failure UX for download/clipboard/pickers/incompatible formats, HTML reopen safety, and six batches P4-A..P4-F with rows S5-01..S5-30. Cross-studio comparison is a binding pre-step for P4-D, pinned to markdown_studio 92b635c2aa6499687e573b5f67ba7809d3d10007 and notepad_studio 690cfc8e8e032fe78044da5fcdbe961baffde3c4 (all three peers currently share the same legacy v1 wire contract). Authorized prior-test contract updates are explicit and review-scoped: S4-33 re-anchors to the frozen Phase 3 identity constants (live identity moves to S5-29), and three Phase 2 top-level JSON/.nb key-set assertions add the two documented fields. No application or test change in this commit; Gate G4 is not declared; nothing pushed in this step.

## P4-A coder batch - .nb document format v1 and JSON exact round trips - 2026-12-03
- Implemented per the binding handoff §5 (docs/remediation/Notebook_Studio_Phase4_Handoff.md; committed 34e355d, Addenda A/B): NB_FORMAT='notebook-studio' / NB_FORMAT_VERSION=1; buildNotebookDocument is the single .nb/.json shape (format, formatVersion, id, name, cells; cells via the existing toPersistedCell allowlist) used by exportJson and persistedNotebookJson; notebookDocumentError validates the envelope before cells (missing pair = legacy accepted; wrong format, missing half, or any formatVersion other than integer 1 rejected atomically); applyImportedNotebooks preserves a non-colliding notebook id and regenerates/logs on collision. A running cell exports executionCount:null (run start clears its committed output); exports read committed state only and never call saveState. No HTML/Markdown/Jupyter, P3-A/B/C/D/E, storage key, schemaVersion, output persistence or Studio Bus change.
- tests/phase4-a-format.spec.js: S5-01..S5-06 on file:// + loopback HTTP and Chromium + Firefox, fresh contexts, trackErrors(...).expectNone(); S5-02 imports into a fresh browser context (no id collision/flush); S5-03 is split into S5-03a (legacy) and S5-03b (workspace state) so each starts clean; no fixed sleeps, no .skip/.only.
- Authorized prior-test contract updates only (handoff §12.3): S4-33 re-anchors to the frozen Phase 3 identity constants (511778be/1976EFE2/210,242/5,270/5,271) and keeps every record/trust/decision/G3 anchor; three Phase 2 top-level JSON/.nb key-set assertions now include format/formatVersion (per-cell keys and transient-absence checks unchanged). No other prior test changed.
- Evidence: P4-A matrix 28/28 (14 Chromium, 14 Firefox; 14 file, 14 http); negative control on the byte-exact Phase 3 app (blob 511778be..., %TEMP% copy 204,972 LF bytes, hash-verified, NB_APP_PATH) 12 failed / 16 passed — S5-01/S5-04/S5-05 fail on all four combos, S5-02 is a pre-green round-trip lock, S5-03a/S5-03b/S5-06 are locks; P1 import+persistence 232/232; P2-A 82/82; P3-F 6/6; stability repeat-each=5 140/140; full matrix 548/548 at --workers=4; rollback 2/2; list 548 tests in 13 files; inline syntax OK (169,720 chars); spec parse and scoped git diff --check clean.
- App identity: blob 9587dafb161728907181cb67c6d32f96ecf8bf1b; SHA-256 52FB30151D5A057CC825BA54F6BAD457B23C681DF971FC413425B74344D077A0 (212,909 CRLF bytes / 5,331 pairs / 5,332 lines). Gate G4 NOT declared; QA/auditor independent; QA/auditor reports not created by the coder; nothing pushed, merged, reset, cleaned, stashed or switched.

## P4-A follow-up - notebook-id collision repair coverage (S5-04b) - 2026-12-03
- The P4-A collision-repair path (a preserved imported notebook id that duplicates an open notebook) was implemented but not covered by a row. Added S5-04b: import the same document twice, assert both tabs remain, the second notebook id is regenerated (never merged/overwritten), and one collision-repair log entry is recorded. No application change (blob 9587dafb161728907181cb67c6d32f96ecf8bf1b; SHA-256 52FB30151D5A057CC825BA54F6BAD457B23C681DF971FC413425B74344D077A0; 212,909 bytes / 5,331 CRLF / 5,332 lines). Handoff Addendum B and the record/row index now include S5-04b.
- Re-ran the affected chain on the same app blob: P4-A matrix 32/32 (16 Chromium, 16 Firefox; 16 file, 16 http); negative control on the byte-exact Phase 3 app 16 failed / 16 passed (S5-01/S5-04/S5-04b/S5-05 fail on all four combos; S5-02 is a pre-green round-trip lock; S5-03a/S5-03b/S5-06 are locks); stability repeat-each=5 160/160; full matrix 552/552 at --workers=4; rollback 2/2; list 552 tests in 13 files; inline syntax OK (169,720 chars); spec parse and scoped git diff --check clean. P1 232/232, P2-A 82/82 and P3-F 6/6 remain valid on the same app blob. Gate G4 NOT declared; nothing pushed.

## P4-A QA remediation batch - QA-P4A-01..04 - 2026-12-03
- Resolved the findings in docs/audit/Notebook_Studio_Phase4A_QAQC.md (independent review of 1e17eea: PASS WITH FINDINGS). QA-P4A-01 (Low, test strength): S5-05 now polls until the edit's autosave settles, captures np_notebook_state, runs the JSON+HTML exports, and asserts the storage string is byte-identical (the pending cell is 6 s so it cannot commit/save inside the window). QA-P4A-02 (Low): S5-02 asserts no repair entries; S5-04b asserts exactly one collision-repair entry. QA-P4A-03 (Informational): the record now states exports never read the live output DOM and __runState is read only to withhold a running cell's executionCount (Addendum A). QA-P4A-04 (Informational, application edge): a workspace activeId that pointed at a collision-repaired notebook fell back to the last imported tab; applyImportedNotebooks now records an old→new id map and remaps result.activeId, and the new S5-04c covers it (the repaired tab stays active). This is the only application change in the remediation.
- Post-remediation evidence (final app blob 0286321bc7c0511a4fbd7c3a714ec0fa935a1a88; SHA-256 E0D6B02D956CCCBA104DB9AF376AEF81065045AEC0676FB148D3186063F0CBFF; 213,241 CRLF bytes / 5,338 pairs / 5,339 lines; the QA-reviewed build was 9587dafb...): P4-A matrix 36/36 (18 Chromium, 18 Firefox; 18 file, 18 http); negative control on the byte-exact Phase 3 app 20 failed / 16 passed (S5-01/S5-04/S5-04b/S5-04c/S5-05 fail on all four; S5-02 pre-green; S5-03a/S5-03b/S5-06 locks); P1 232/232; P2-A 82/82; P3-F 6/6; stability repeat-each=5 180/180; full matrix 556/556 at --workers=4; rollback 2/2; list 556 tests in 13 files; inline syntax OK (170,052 chars); spec parse and scoped git diff --check clean. Gate G4 NOT declared; nothing pushed.

## P4-A auditor remediation - AUD-P4A-01/02 - 2026-12-03
- Resolved the actionable findings in docs/audit/Notebook_Studio_Phase4A_Auditor_Decision.md (c863676: P4-A PASS with non-blocking findings). AUD-P4A-01 (Low, coverage): S5-04 now also imports a document with format but no formatVersion, a formatVersion but no format, and formatVersion 1.5 / null / true, each rejected atomically with the exact message. AUD-P4A-02 (Informational, byte exactness): S5-01 asserts nb.bytes === json.bytes in addition to the structural deep equality. AUD-P4A-03 (Informational, failed-run count) is documented as a P4-B/P4-E semantic: after a committed run, a later failed run leaves the previous executionCount while exporting no committed output. AUD-P4A-04 (Informational, duplicate ids inside one workspace) is documented: both tabs survive, the collision repair regenerates ids, activeId resolves last-wins, no merge/overwrite. No application change (blob 0286321bc7c0511a4fbd7c3a714ec0fa935a1a88; SHA-256 E0D6B02D956CCCBA104DB9AF376AEF81065045AEC0676FB148D3186063F0CBFF; 213,241 bytes / 5,338 CRLF / 5,339 lines).
- Post-remediation evidence (same app blob): P4-A matrix 36/36; negative control 20 failed / 16 passed (S5-01/S5-04/S5-04b/S5-04c/S5-05 fail on all four; S5-02 pre-green; S5-03a/S5-03b/S5-06 locks); stability repeat-each=5 180/180; full matrix 556/556 at --workers=4 on the quiet rerun (first attempt 554/556, two Firefox 60 s waitForSelector boot timeouts on S4-28 and S5-01; timeouts were not counted as passes); rollback 2/2; list 556 tests in 13 files; inline syntax OK (170,052 chars); spec parse and scoped git diff --check clean. Gate G4 NOT declared; nothing pushed.

## P4-A QA residual closure - S5-02 byte-exact round trip - 2026-12-03
- QA's closure noted one non-blocking residual: S5-02 compared the round-tripped document structurally but not byte-exactly (the auditor's second suggestion). S5-02 now asserts second.bytes === first.bytes in addition to the deep equality, so a post-import key-order/format drift fails. No app change (blob 0286321bc7c0511a4fbd7c3a714ec0fa935a1a88). Targeted S5-02 4/4 (both browsers, both origins); P4-A matrix 36/36; spec parse and scoped git diff --check clean. This closes the last P4-A test residual; P4-B starts from this build.

## P4-B coder batch - Jupyter nbformat 4.4 validation, outputs and polyglot metadata - 2026-12-03
- Implemented per the binding handoff §6 (docs/remediation/Notebook_Studio_Phase4_Handoff.md §3.2; committed 34e355d): JUPYTER_NBFORMAT 4 / minor 4 / 2 MiB PNG cap; jupyterSource, buildJupyterOutputs and buildJupyterNotebook; exportIpynb now emits schema-valid cells (markdown cells without outputs/execution_count, code cells with a real outputs array), committed outputModel only (stdout/stderr streams, execute_result text/plain, tables flattened to TSV, plots as image/png, code-cell markdown output as text, HTML/CSS previews as an explicit note), per-cell metadata.notebook_studio={language,cellId}, and honest language metadata (single-language python/js language_info+kernelspec, otherwise omitted with an explicit polyglot/languages declaration). parseIpynbCells was rewritten: nbformat 4 required; language precedence per-cell metadata → language_info → kernelspec → python; preserved cell ids; raw→markdown and unknown-language repairs; supported streams/text/PNG outputs imported into the transient outputModel with strict base64/size validation and HTML/markdown/JSON MIME ignored. Vendored the official jupyter/nbformat v5.10.4 4.4 schema (15,703 bytes; SHA-256 DDDF3BFF...) and added the offline draft-04 subset validator tests/helpers/nbformat-validate.js.
- Authorized prior-test contract update only: phase2-qa-strengthening QA-S2-03's .ipynb cell-shape assertion now matches the valid 4.4 shape (markdown: cell_type/metadata/source; code: cell_type/execution_count/metadata/outputs/source with an array), keeping the transient-field bans; handoff §12.3 item 2b and record §2.7 record it. No other prior test changed.
- Evidence: P4-B matrix 24/24 (12 Chromium, 12 Firefox; 12 file, 12 http); negative control on the byte-exact P4-A app (blob 0286321b..., %TEMP% copy 207,903 LF bytes, hash-verified, NB_APP_PATH) 24/24 failed (all six rows on all four combos); P1 232/232; P2-A 82/82; P3-F 6/6; P4-A 36/36; stability repeat-each=5 120/120; full matrix 580/580 at --workers=4; rollback 2/2; list 580 tests in 14 files; inline syntax OK (181,423 chars); spec/helper parse and scoped git diff --check clean.
- App identity: blob fdc6edc0ae5e0ff6fb12b1737634d94024f5d20e; SHA-256 00B53E90E8817B7BC9449A95167CD74C68621B315F200DBE4035E4B195ABD1A7 (224,621 CRLF bytes / 5,610 pairs / 5,611 lines). Schema pin: jupyter/nbformat v5.10.4, nbformat/v4/nbformat.v4.4.schema.json, 15,703 bytes, SHA-256 DDDF3BFF4C0BD42BD467117321D72BCEDDB8DE7361B0CC9581BD8318E9B4D3C8. Gate G4 NOT declared; QA/auditor independent; QA/auditor reports not created by the coder; nothing pushed.

## P4-B pre-QA follow-up - nbformat rejection coverage and import refinements - 2026-12-03
- Added direct S5-10 coverage that a .ipynb with nbformat 3 and one with a missing nbformat are rejected atomically with exact messages and no tab change. Tightened the imported PNG cap to the documented decoded 2 MiB limit (Math.ceil(2 MiB * 4 / 3) + 4 base64 chars). Foreign markdown attachments now produce a repair note instead of disappearing silently. No other behavior change.
- Evidence on the refined app blob ea5e788920e55f055e2e7c13af5ea34cd91b932a (SHA-256 02BA394B1CF4DA347347ADCFB9BC6102DB6420D2EAB81045D6AB2D58ADF6E20D; 224,879 bytes / 5,615 CRLF / 5,616 lines): P4-B matrix 24/24; negative control on the byte-exact P4-A app 24/24 failed; P1 232/232; P2-A 82/82; P3-F 6/6; P4-A 36/36 on the clean rerun (one chain attempt hit four Firefox 60 s waitForSelector boot timeouts; the full matrix was green); stability repeat-each=5 120/120; full matrix 580/580 at --workers=4; rollback 2/2; list 580 tests in 14 files; inline syntax OK (181,681 chars); spec parse and scoped git diff --check clean. Gate G4 NOT declared; nothing pushed.

## P4-B QA remediation batch - QA-P4B-01..07 - 2026-12-03
- Resolved the findings in docs/audit/Notebook_Studio_Phase4B_QAQC.md (independent review of ea5e7889: PASS WITH FINDINGS). QA-P4B-01: execution_count is accepted only for code cells and only as a non-negative integer; fractional and markdown/raw counts import as null (S5-10 counts fixture + re-export assertion). QA-P4B-02: PNG base64 must be canonical (length % 4) and is decoded with atob; decoded bytes must be <= 2 MiB (S5-12 oversized fixture). QA-P4B-03: a running cell exports execution_count null and outputs [] (new S5-08b). QA-P4B-04/05: S5-12 asserts two image/png repairs and no output iframe, so invalid-PNG-accept and hostile-HTML-iframe mutants are caught. QA-P4B-06: the offline validator uses own-property checks for required/properties/additionalProperties; S5-07 adds root- and cell-level toString extra-property fixtures. QA-P4B-07: an unknown per-cell language repair names the actual resolved fallback.
- Evidence on the final app blob 975febf024b698228ee5119c5e536c3f08d4e6ac (SHA-256 C25876FB0584EBD618BE5F72580DCE9D6D13A655343A0872F3D0DF9EB5AF74F0; 225,453 bytes / 5,625 CRLF / 5,626 lines): P4-B matrix 28/28 (14 Chromium, 14 Firefox; 14 file, 14 http); negative control on the byte-exact P4-A app 28/28 failed; P1 232/232; P2-A 82/82; P3-F 6/6; P4-A 36/36; stability repeat-each=5 140/140; full matrix 584/584 at --workers=4; rollback 2/2; list 584 tests in 14 files; inline syntax OK (182,255 chars); spec/helper parse and scoped git diff --check clean. Two environment-only reruns were required (Firefox 60 s boot timeouts in stability; Firefox font-CDN CORS noise in the first full matrix); no assertion failures and no timeout was counted as a pass. Gate G4 NOT declared; nothing pushed.

## P4-B QA closure residuals - QA-P4B-08/09/10 - 2026-12-03
- QA's closure of QA-P4B-01..07 (54ca0f4) confirmed all seven closed and surfaced two new low residuals plus one informational item. QA-P4B-08 (legacy counts): normalizeCellRaw, toPersistedCell and buildJupyterNotebook now require a non-negative integer executionCount; a legacy .nb with 1.5 imports as no count and exports as null in JSON/.nb/.ipynb (S5-10 fractional-.nb fixture). QA-P4B-09 (test strength): S5-12's oversized PNG is now canonical base64 of length 2,796,204 decoding to 2,097,153 bytes (2 MiB + 1), so the decoded-size branch is exercised instead of the length/format rejection. QA-P4B-10 (Informational): import-only text/html is ignored entirely; a weaker mutant's html block would only reach the restore placeholder (no iframe, no execution), so the implemented behavior is the strict one.
- Evidence on the final app blob 6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2 (SHA-256 CCA99E921A69EB7265F877C917F2100C160BCE2C29368124377AA2F50F1ED520; 225,932 bytes / 5,632 CRLF / 5,633 lines): P4-B matrix 28/28; negative control on the byte-exact P4-A app 28/28 failed; P1 232/232; P2-A 82/82; P3-F 6/6; P4-A 36/36; stability repeat-each=5 140/140 at --workers=4 (10-worker attempts hit Firefox font-CDN CORS console noise; no assertion failures, no timeouts counted as passes); full matrix 584/584 at --workers=4; rollback 2/2; list 584 tests in 14 files; inline syntax OK (182,734 chars); spec/helper parse and scoped git diff --check clean. Gate G4 NOT declared; nothing pushed.

## P4-B auditor remediation - AUD-P4B-01/03 - 2026-12-03
- Resolved the actionable findings in docs/audit/Notebook_Studio_Phase4B_Auditor_Decision.md (8167247: P4-B PASS with non-blocking findings). AUD-P4B-01 (Low, coverage): S5-08 now runs and validates a CSS cell as well as an HTML cell, and both must emit the explicit HTML/CSS preview note, so a CSS-only branch drop fails. AUD-P4B-03 (Informational, negative-set breadth): S5-07 now also rejects a missing nbformat, a code cell without outputs, a bad output_type, and a language_info missing name, in addition to the inherited-key fixtures. AUD-P4B-02 (failed-run count) and AUD-P4B-04 (comparative round trip) remain documented P4-E/coverage notes. No application change (blob 6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2).
- Evidence (app unchanged): P4-B matrix 28/28; negative control 28/28 failed; stability repeat-each=5 140/140 at --workers=4; full matrix 584/584 at --workers=4 on the quiet rerun (first attempt 583/584, one Firefox S5-09 60 s waitForSelector boot timeout; not counted as a pass); rollback 2/2; list 584 tests in 14 files; inline syntax OK (182,734 chars); spec parse and scoped git diff --check clean. Nothing pushed.

## P4-C coder batch - adaptive Markdown fences and exact text - 2026-12-03
- Implemented per the binding handoff §7 (docs/remediation/Notebook_Studio_Phase4_Handoff.md; committed 34e355d, Addendum C): longestBacktickRun/chooseMarkdownFence (max(3, longest run + 1)), normalizeFenceLanguage (lowercase [a-z0-9_+.-], fallback text), and exportMarkdownDocument (header, verbatim markdown cells, adaptive fenced code cells); the exportMarkdown handler uses it and the fixed 3-backtick construction is gone. .md import is unchanged (documented lossy interchange). The live editor normalizes CRLF to LF, so exactness is defined on the editor's LF text (Addendum C); no CRLF-preservation claim.
- tests/phase4-c-markdown.spec.js S5-13..S5-16 on file:// + loopback HTTP and Chromium + Firefox, fresh contexts, trackErrors(...).expectNone(); a test-side fence reader extracts code text; no fixed sleeps, no .skip/.only.
- Evidence: P4-C matrix 16/16 (8 Chromium, 8 Firefox; 8 file, 8 http); negative control on the byte-exact P4-B app (blob 6b8e5258..., %TEMP% copy 220,300 LF bytes, hash-verified, NB_APP_PATH) 8 failed / 8 passed — S5-13/S5-16 fail on every combo (fixed 3-backtick fence truncates/exposes runs), S5-14/S5-15 pass as documented locks; P1 232/232; P2-A 82/82; P3-F 6/6; P4-A 36/36; P4-B 28/28; stability repeat-each=5 80/80 at --workers=1 (4- and 2-worker attempts hit Firefox font-CDN CORS console noise only, zero assertion failures); full matrix 600/600 at --workers=4; rollback 2/2; list 600 tests in 15 files; inline syntax OK (184,029 chars); spec parse and scoped git diff --check clean.
- App identity: blob 4991bdc5844e6858b0eb875545e517f6e01d699d; SHA-256 16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D (227,227 CRLF bytes / 5,668 pairs / 5,669 lines). Gate G4 NOT declared; QA/auditor independent; QA/auditor reports not created by the coder; nothing pushed.

## P4-C QA remediation batch - QA-P4C-01/02/03 - 2026-12-03
- Resolved the findings in docs/audit/Notebook_Studio_Phase4C_QAQC.md (independent review of e687cb9: PASS WITH FINDINGS). QA-P4C-01 (Low, test strength): S5-15 now drives the real language <select> to a synthetic "Weird Lang" option (asserting weirdlang) and to the empty value the DOM resolves for a non-option string (asserting text), so removing normalizeFenceLanguage fails; an independent mutant (emit cell.language instead of the normalized value) fails S5-15 2/2 on Chromium and the repository blob stayed 4991bdc5... . QA-P4C-02 (Informational): S5-14 now uses Unicode, trailing spaces and trailing newlines and asserts the whole Markdown document byte-exactly (header + verbatim source + newline), not only startsWith. QA-P4C-03 (Informational): the test-side fence reader carries an explicit limitation comment (fenced Markdown inside a markdown cell would be misread; fixtures avoid it). Handoff Addendum D pins the exact normalization rule (trim, lowercase, strip to [a-z0-9_+.-], text only when the result is empty) and records the changed control classification.
- No application change (blob 4991bdc5844e6858b0eb875545e517f6e01d699d; SHA-256 16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D; 227,227 bytes / 5,668 CRLF / 5,669 lines). Evidence on the final spec bytes: P4-C matrix 16/16; negative control on the byte-exact P4-B app 12 failed / 4 passed (S5-13/S5-15/S5-16 fail on all four; S5-14 is the verbatim-markdown lock) — the stronger S5-15 is now a non-vacuous discriminator instead of a canonical-language lock; stability repeat-each=5 80/80 at --workers=4; full matrix 600/600 at --workers=4 on the clean rerun (an earlier attempt had 4 Chromium 60 s CodeMirror boot timeouts, no assertion failures and no timeout counted as a pass); rollback 2/2; list 600 tests in 15 files; inline syntax OK (184,029 chars); spec parse and scoped git diff --check clean. Gate G4 NOT declared; nothing pushed.

## P4-C QA closure - 2026-12-03
- Independent QA closure 9b2e4c5 amended the P4-C verdict to PASS: QA-P4C-01/02/03 closed with independent mutants (normalizer removal and lowercase-without-strip both fail S5-15 4/4; an extra space after Markdown source fails S5-14 4/4; a whitespace-only-strip mutant survives as informational residual R-P4C-01 because the synthetic probes do not exercise the full punctuation class). Independently reproduced on ca280b3 with app blob 4991bdc5...: S5-14/S5-15 4/4 each, P4-C matrix 16/16, control 12 failed / 4 passed, full matrix 600/600 at --workers=4, stability 80/80, --list 600 in 15 files, inline 184,029, spec parse and diff check clean. The record now notes R-P4C-01. No app, test, fixture or prior report changed by QA; nothing pushed.

## P4-C auditor remediation - AUD-P4C-01/02 - 2026-12-03
- Resolved the actionable finding in docs/audit/Notebook_Studio_Phase4C_Auditor_Decision.md (d82835c: P4-C PASS with informational findings). AUD-P4C-01: S5-15 now also drives the real language control to a synthetic "C++ (legacy)" option and asserts the info string c++legacy, pinning the allowed + class and the deletion of spaces/parentheses; a whitespace-only-strip mutant now fails (c++(legacy)) and a stripper that deletes + would fail (clegacy). AUD-P4C-02 (test-side fence reader limitation) remains noted; the app emits Markdown verbatim and correct. No application change (blob 4991bdc5844e6858b0eb875545e517f6e01d699d; SHA-256 16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D).
- Evidence on the final spec bytes: S5-15 targeted 8/8 Chromium; P4-C matrix 16/16; negative control 12 failed / 4 passed (unchanged); stability repeat-each=5 80/80 at --workers=4; full matrix 600/600 at --workers=4; rollback 2/2; list 600 tests in 15 files; inline syntax OK (184,029 chars); spec parse and scoped git diff --check clean. Gate G4 NOT declared; nothing pushed.

## P4-C AUD-P4C-01 QA closure - 2026-12-03
- QA closure 5c38901 confirmed AUD-P4C-01 closed: independent mutants that lowercase and strip only whitespace (leaving punctuation) and that drop '+' from the allowed class both fail S5-15 4/4; P4-C remains PASS. QA recorded R-P4C-02 (the C++ (legacy) probe does not exercise the literal '.', '-' or '_' of the allowed class), informational only. Corrected the Addendum D wording that overstated the '+'/'.' pinning and noted R-P4C-02 in the record. No app or test change (blob 4991bdc5844e6858b0eb875545e517f6e01d699d). Nothing pushed.

## P4-D pre-step - cross-studio protocol comparison - 2026-12-03
- Wrote docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md (handoff §11) before any P4-D code. Pinned peers by extracting their app files at the exact commits: Markdown Studio 92b635c2aa6499687e573b5f67ba7809d3d10007 (scripts/markdown-studio.html, blob 567402aac4d087dd1695309fd2a561c8d033de9d, SHA-256 759C2A95F27D576BD2D0979A8AA05AE471FB21BCC57113E0D70F529261C13139, 237,594 bytes) and Notepad Studio 690cfc8e8e032fe78044da5fcdbe961baffde3c4 (scripts/notepad-studio.html, blob 5c30b6328d46e3fad07f3e67b6a10c8c61c29d66, SHA-256 CD5B49DF8957C7FBFFBC0E05BEBF65BFEEF7E62846C56D9AE738FBD7688AA156, 147,840 bytes). Neither peer working tree was modified.
- Recorded the shared legacy v1 wire contract with verbatim send/receive/boot/focus excerpts from all three peers: channel gemini_studio_bus, key gemini_studio_transfer_queue_v1, array slice(-10), message {id,targetApp,title,language,content,timestamp}, sender defaults notebook=python / markdown=markdown / notepad=text, unconditional Sent toast before any ack, remove-by-id then insert, no dedupe/expiry/size limit/ack. Diff table covers channel/key/cap, fields, defaults, removal and toast timing, insertion, duplicate broadcasts, multi-tab behavior, failure handling. Compatibility decision: v2 is additive on the same channel/key/array; v1 receivers ignore the extra fields and insert once; v1 messages are normalized and deduped by a v2 receiver; the ack shape carries no targetApp so v1 receivers ignore it; gemini_studio_bus_state_v2 is private to v2; v1 queue truncation is tolerated and the durable processed/ack records are the at-most-once authority; same-origin scope is explicit; no delivery claim without an ack. Drift rule freezes the channel/key/array shape for Phase 4.
- The real-browser v1↔v2 peer probe is blocked until v2 exists (truthful queued-vs-delivered status is the v2 behavior); it will be executed and recorded as a dated addendum during P4-D. No app/test change in this commit (app blob 4991bdc5844e6858b0eb875545e517f6e01d699d). Gate G4 NOT declared; nothing pushed.
