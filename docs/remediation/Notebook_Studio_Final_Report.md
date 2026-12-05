# Notebook Studio — final remediation report (Phase 6)

Status: **Phase 6 complete; Gate G6 DECLARED** by the independent auditor for the tested scope
(`docs/audit/Notebook_Studio_Phase6_Auditor_Decision.md`, commit `a08b38a`). This report is the
issue-by-issue audit, behavioral diff, rollback and handoff record required by
`notebook_studio_remediation_plan.md` §9 and §11. It does not modify the plan, the rollback fixture,
prior-phase records or prior QA/audit reports.

Date: December 5, 2026. Branch: `wp/phase1`. Binding specification:
`docs/remediation/Notebook_Studio_Phase6_Handoff.md`. Disposition evidence is in
`docs/remediation/Notebook_Studio_Phase6_Implementation_Record.md`. Test mapping is in
`docs/remediation/Notebook_Studio_Phase6_Evidence_Index.md`.

## 1. Frozen candidate and immutable baseline

| Item | Value |
| --- | --- |
| Baseline commit | `8321e8c00ff917cc61c97964bfd6365610f15137` (`main` at review) |
| Baseline source blob | `d0dddc013c760e3047907d3c7948cede9be85a5a` |
| Baseline size / LF SHA-256 | 111,401 bytes / `259C0A7ED880E90C34E2409696494A83CFD59326E33CEA4CC1914AF9770AD944` |
| Baseline byte copy | `tests/fixtures/rollback-baseline.html` (identical blob and SHA-256) |
| Frozen final blob | `84342be6cd84f3ad312ac747aeb2d1c70e76a33c` |
| Frozen final SHA-256 | `7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C` |
| Frozen final size | 256,613 bytes / 6,373 CRLF / 6,374 lines |
| Pinned plan blob | `9941b6ba12fc6423a3ec81a530c97ac72ac964fc` (unchanged) |
| App change since Phase 5 close | none: `git diff 847d743..HEAD -- scripts/notebook-studio.html` is empty |

The frozen candidate is the Phase 5 final app; Phase 6 adds no application behavior. All Phase 6
changes are documentation, the generated patch/checksums and a test-only guard spec.

## 2. Tested environment and browser matrix

| Dimension | Values |
| --- | --- |
| Required matrix | Chromium + Firefox, each on `file://` and loopback HTTP (`http://127.0.0.1:<port>`) |
| OS | Windows (local), Node v24.20.0, Playwright 1.65.1 |
| Supplementary | system Chrome and Edge channels via `playwright.supplementary.config.js` (not CI, reported separately) |
| Outside the matrix | WebKit; real OS pickers/permissions; real Pyodide/matplotlib/sql.js; true CDN-denied operation; live GitHub Actions |
| Fixtures | synthetic only; fresh isolated contexts; no real user data |

## 3. Gate re-run on the frozen candidate (S7-02)

Every gate is re-run on the single frozen candidate; no earlier passing build is substituted.

| Gate | Evidence on the frozen candidate |
| --- | --- |
| G0 — baseline and harness | Baseline blob/SHA frozen above; baseline byte copy is the rollback fixture; harness is the committed Playwright suite (23 spec files plus the Phase 6 guard) |
| G1 — data integrity | `tests/phase1-persistence.spec.js`, `phase1-import.spec.js`, `phase1-rollback.spec.js`; N04/N05/N08/N11/D001 dispositions in §5 |
| G2 — trust boundaries | `tests/phase2-security.spec.js`, `phase2b-js-isolation.spec.js`, `phase2-qa-strengthening.spec.js`; N01/N02/N03/N12/N14 dispositions in §5 |
| G3 — deterministic runtimes | `tests/phase3-*.spec.js` (determinism, run-all, Pyodide queue, retention, runtime limits, static guards); N06/N07/N18/N19 |
| G4 — formats and Studio Bus | `tests/phase4-*.spec.js`; Jupyter 4.4 validation, `.nb` schemaVersion 1, Studio Bus v2 + v1 compatibility; N09/N10/N12/N13/N17 |
| G5 — accessibility/dependency/controls | `tests/phase5-*.spec.js`; accessibility subset, UI states, missing-CDN boot guard, control inventory, Mermaid decision; N13/N15/N16–N19 |

Final run evidence (exact counts, timings and commands) is recorded in
`docs/remediation/Notebook_Studio_Phase6_Implementation_Record.md` §3 and in
`docs/remediation/Notebook_Studio_Phase6_Evidence_Index.md`. Gate G5 remains declared by the
independent auditor (`docs/audit/Notebook_Studio_Phase5E_Auditor_Decision.md`, commit `8666807`).

## 4. Baseline→final diff review (S7-03)

Source-only diff (`scripts/notebook-studio.html`, `8321e8c..HEAD`):

| Measure | Value |
| --- | --- |
| Files | 1 |
| Insertions / deletions | **3,774 / 612** |
| Whitespace-insensitive insertions / deletions | **3,693 / 531** |
| Git blob before → after | `d0dddc0` → `84342be` |

The whitespace-insensitive delta is close to the raw delta (81 insertions / 81 deletions are
whitespace-only), so the change is substantive remediation rather than a reformatting pass. The
line-ending and indentation differences that do exist are confined to edited regions; the app was
not reflowed wholesale.

**No lost features.** The plan §1 feature inventory was checked against the frozen candidate at the
feature level, each retained feature having source and test evidence:

| Feature | Retained | Evidence |
| --- | --- | --- |
| Markdown rendering (sanitized, collapse/edit) | yes | `phase4-c-markdown`, `phase2-security` S2-03, `phase5-b` S6-09 |
| Python / Pyodide execution, packages, inspector | yes | `phase3-b-pyodide-queue`, `phase3-e-runtime-limits`, `phase5-b` S6-10/S6-11 |
| JavaScript execution | yes, now isolated | `phase2b-js-isolation` S3-01…S3-15 |
| HTML and CSS previews | yes, sandboxed | `phase2-security` S2-01/S2-02, `phase5-b` S6-12/S6-13 |
| JSON / YAML cells | yes | `phase1-import`, `phase5-a` S6-01 |
| SQL / sql.js | yes, documented scope | `phase3-e-runtime-limits` S4-26…S4-28 |
| Multiple tabs | yes | `phase1-persistence`, `phase5-a` S6-02 |
| Browser persistence and recovery | yes | `phase1-persistence` N1-08…N1-14 |
| Native file I/O with download fallback | yes | `phase4-e-failure-ux` S5-25…S5-27 |
| Variable inspector | yes | `phase3-b` S4-08/S4-11 |
| Plot rendering and long output | yes | `phase5-b` S6-14, `phase3-d-retention` |
| Studio Bus transfers | yes, v2 + v1 compatibility | `phase4-d-studio-bus` S5-17…S5-22 |
| Command palette | yes, accessible dialog | `phase5-a` S6-03 |
| Import/export: `.nb`, JSON, Jupyter, Markdown, HTML | yes | `phase4-a-format`, `phase4-b-jupyter`, `phase4-c-markdown`, `phase4-e` |
| Demo/starter notebook | yes | `phase1-persistence` load-starter rows |

**Intentional compatibility changes** (documented, not feature loss): JavaScript cells run in an
isolated sandbox rather than the host realm, so host globals/storage are unreachable and `nbVars`
lives in the sandbox and resets on reload; HTML previews are not auto-restored (placeholder until
re-run); rendered output is transient and never persisted or exported as live HTML; Markdown fails
closed when its sanitizer is unavailable.

## 5. Issue-by-issue dispositions (S7-04)

Taxonomy: `fixed`, `disproved`, `deferred (approved)`, `failed`, `blocked`, `not run`. Severity is
the plan's original priority (P0/P1/P2), not a claim of proven exploit. Blocked/not-run are never
counted as passes.

| ID | Sev | Root cause | Change reference | Tests / evidence | Disposition |
| --- | --- | --- | --- | --- | --- |
| N01 | P0 | JS cells executed with `new Function` in the host realm | Phase 2B: sandboxed `allow-scripts` iframe, private MessageChannel, coercive bootstrap CSP | `phase2b-js-isolation` S3-01…S3-15 | fixed |
| N02 | P0 | CSS cells wrote a host `<style>` via `outputEl.innerHTML` | Phase 2A: CSS preview in a scriptless sandboxed iframe; host untouched | `phase2-security` S2-01/S2-02, `phase2-qa-strengthening` QA-S2-06 | fixed |
| N03 | P0 | Rendered output HTML snapshotted/restored/exported raw | Phase 2A: structured `outputModel` blocks; DOM/`textContent` renderer; no rendered HTML persisted | `phase2-qa-strengthening` QA-S2-03/04/05/07, `phase4-e` S5-23c | fixed |
| N04 | P0 | Close removed the notebook before snapshotting edits | Phase 1: central editor→model sync; close/switch semantics | `phase1-persistence` N1-15…N1-18 | fixed |
| N05 | P0 | Exports read stale `cell.content` | Phase 1: direct sync at every export/save/transfer handler | `phase1-persistence` N1-01…N1-07, `phase4-a` S5-05 | fixed |
| N06 | P1 | Async runs wrote stale DOM/state | Phase 3: per-cell generations, identity checks, commit gate, run-all policy | `phase3-determinism` S4-01…S4-06, `phase3-c-run-all` | fixed |
| N07 | P1 | One mutable `activeExecutingCellOutput` routed Pyodide output | Phase 3: serialized Pyodide queue with per-run sinks; inspector serialized | `phase3-b-pyodide-queue` S4-07…S4-12 | fixed |
| N08 | P1 | Duplicated import parsing; unvalidated `parsed.cells` | Phase 1/4: shared `parseNotebookDocument`, limits, atomic `applyImportedNotebooks` | `phase1-import`, `phase4-a` S5-01…S5-06 | fixed |
| N09 | P1 | Jupyter export wrote empty outputs and labelled everything Python | Phase 4B: nbformat 4.4 export; committed text/PNG outputs; explicit polyglot metadata; language-aware import | `phase4-b-jupyter` S5-07…S5-12 | fixed (documented polyglot limits) |
| N10 | P1 | At-least-once localStorage queue with no durable dedupe/ack | Phase 4D: Studio Bus v2 IDs/ack/dedupe/TTL; v1 compatibility | `phase4-d-studio-bus` S5-17…S5-22 | fixed |
| N11 | P1 | Save failures not propagated; recovery could lose edits | Phase 1: recovery envelope, honest status, quota handling, rebuild syncs | `phase1-persistence` N1-08…N1-14; G1 auditor | fixed |
| N12 | P1 | Raw Markdown/HTML could enter host or export | Phase 2A/4E: fail-closed sanitizer; script-free static HTML export | `phase2-security` S2-03, `phase2-qa-strengthening` QA-S2-01/02/05, `phase4-e` S5-23c | fixed |
| N13 | P2 | Markdown coverage gaps; no Mermaid/MathJax pipeline | Phase 4C: fence-aware Markdown import/export and exact-text tests; Phase 5D: Mermaid/MathJax decision (not implemented) | `phase4-c-markdown` S5-13…S5-16, `phase5-d` S6-20 | fixed (Mermaid/MathJax deferred, approved) |
| N14 | P2 | Error-log rows interpolated text into inline `onclick` | Phase 2A: `createElement`/`textContent`; delegated `data-*` handlers | `phase2-security`, `phase2-qa-strengthening` | fixed |
| N15 | P2 | CDN-only dependencies; no integrity/CSP posture; false offline assumptions | Phase 5C: pinned inventory, CodeMirror boot guard, honest failures, no offline claim; SRI/CSP evaluated and not adopted for `file://` | `phase5-c-dependency-ci` S6-15/S6-16 | fixed (SRI/CSP not adopted; documented) |
| N16 | P2 | No committed automated harness or full CI | Phase 0–5: committed Playwright suite + static guards + CI workflow running syntax and full matrix | `tests/*.spec.js`, `.github/workflows/playwright.yml`, `phase5-c` S6-19 | fixed (live Actions execution blocked; workflow+local equivalence verified) |
| N17 | P2 | Clipboard/picker/download/save failure UX inconsistent | Phase 4E: explicit unavailable/denied/cancel/failure states; success only on confirmed outcome | `phase4-e-failure-ux` S5-23…S5-27 | fixed |
| N18 | P2 | Wholesale rerenders; lifecycle/scale untested | Phase 3D/5B: teardown, bounded listeners, output scrolling, narrow layout | `phase3-d-retention` S4-20…S4-25c, `phase5-b` S6-14 | fixed |
| N19 | P2 | One app-wide SQL DB with undocumented scope | Phase 3E: app-wide scope documented, 500-row cap, reset control, isolation tests | `phase3-e-runtime-limits` S4-26…S4-30 | fixed (documented) |
| D001 | P1 | Native save resolved the target tab after `await` | Phase 1: capture notebook/id/name/snapshot before any `await`; silent `AbortError` | `phase1-persistence` N1-27…N1-29b | fixed |

Disposition summary: **20 fixed, 0 disproved, 0 failed, 0 not run.** Row-level counts: fixed 20,
disproved 0, standalone deferred 0, failed 0, blocked 0, not run 0. Two rows carry explicit
approved/documented deferrals within a fixed disposition: N13 (Mermaid/MathJax parity) and N15
(SRI/CSP adoption). One fixed row carries a blocked external sub-check: N16 (live GitHub Actions
execution; the workflow and equivalent local commands are verified). No blocked or not-run row is
counted as a pass.

## 6. Behavioral diff

- **Execution trust:** JavaScript cells run inside a sandboxed, non-same-origin iframe with a
  private channel and a coercive CSP; the host DOM, storage, cookies and network are unreachable.
  CSS and HTML previews stay inside sandboxed frames. Markdown is sanitized fail-closed.
- **Output model:** rendered output is a transient structured model; no rendered HTML is snapshotted,
  persisted, imported or exported. HTML previews are not auto-restored.
- **Determinism:** runs carry generations and identity checks; re-runs, tab switches, deletion and
  edits cannot misattribute output; Pyodide work is serialized; run-all has an explicit policy.
- **Formats:** versioned `.nb` (`schemaVersion` 1) with atomic validated import; Jupyter 4.4 with
  committed text/PNG outputs and explicit polyglot metadata; fence-aware Markdown; script-free HTML.
- **Studio Bus:** v2 message shape with IDs, acknowledgment, dedupe, expiry and v1 compatibility.
- **Accessibility/UI:** ARIA tabs with roving tabindex, palette dialog focus trap/restore, drawer
  semantics, live status regions, AA contrast tokens for the tested text, and 360/768 layouts.
- **Dependencies:** pinned CDN inventory, a visible boot guard when CodeMirror is missing, honest
  lazy-load failures, and no offline-execution claim.
- **Unchanged:** storage keys and `np_notebook_state.schemaVersion` = 1, no output persistence, the
  Studio Bus v2 contract, and the single-file distribution.

## 7. Raw unified patch and reconstruction proof (S7-06)

- Patch: `docs/remediation/Notebook_Studio_Final.patch` — 234,675 bytes, SHA-256
  `89E9983BC52B8E9EB2C9AE2D2C16255D146B0FCB4C0C61434E582580D55D5BDF`.
- Header identifies the immutable baseline and the frozen final:
  `index d0dddc0..84342be 100644`.
- Reconstruction in a clean temporary directory: copy the baseline bytes to
  `scripts/notebook-studio.html`, run `git apply --whitespace=nowarn Notebook_Studio_Final.patch`;
  the result has Git blob `84342be6…` and canonical LF SHA-256 `85DB8DF9…` (250,240 bytes). On the
  audited Windows checkout `.gitattributes` pins the shipped CRLF file at SHA-256 `7220600B…` /
  256,613 bytes. The guard `tests/phase6-final-package.spec.js` re-runs this proof using the
  canonical blob/LF hash, so it holds on any line-ending checkout.
- `.gitattributes` pins the audited line endings and treats the raw patch as binary
  (`-text -whitespace`), so the patch's faithful source whitespace is not a diff-hygiene error and
  the app/docs/specs check out with the same bytes on other platforms.

## 8. Safe rollback (S7-07)

The shipped app can be rolled back to the immutable baseline without touching user data.

1. Replace only `scripts/notebook-studio.html` with the baseline bytes. The **byte-exact route** is to
   copy `tests/fixtures/rollback-baseline.html` over it: LF, 111,401 bytes, blob `d0dddc01…`,
   SHA-256 `259C0A7E…`. `git checkout 8321e8c -- scripts/notebook-studio.html` also restores the
   baseline content, but under `.gitattributes` it materializes CRLF (114,612 bytes, SHA-256
   `7E50E310…`); the two are behaviorally equivalent, and the fixture copy is the audited
   byte-exact baseline.
2. **Do not clear `localStorage`.** The storage key and `np_notebook_state.schemaVersion` = 1 are
   unchanged across Phases 1–6, so the baseline app reads the same saved notebooks. Clearing storage
   is not a rollback step and would destroy user notebooks.
3. Do not delete or rewrite notebook files on disk. Import/export files are ordinary user files and
   are untouched by the rollback.
4. Reload the page. Saved notebooks reappear; rendered output remains transient under both versions
   (Phase 2 made output non-persistent), so output may need a re-run.

Evidence: `tests/phase1-rollback.spec.js` serves the pristine baseline bytes and, in the same isolated
context, verifies that candidate-written workspaces survive the swap (2/2 on the frozen candidate).
No routine procedure in this repository clears browser storage.

## 9. Deliverables, checksums and evidence index (S7-05)

| Deliverable | Path | Resolves to |
| --- | --- | --- |
| Binding handoff | `docs/remediation/Notebook_Studio_Phase6_Handoff.md` | rows S7-01…S7-08, stop conditions |
| Implementation record | `docs/remediation/Notebook_Studio_Phase6_Implementation_Record.md` | identity, commands, results, G6 status |
| Final report (this file) | `docs/remediation/Notebook_Studio_Final_Report.md` | audit, diff, rollback, G6 map |
| Raw patch | `docs/remediation/Notebook_Studio_Final.patch` | §7 reconstruction proof |
| Evidence index | `docs/remediation/Notebook_Studio_Phase6_Evidence_Index.md` | gate/row → command/file |
| Checksums | `docs/remediation/Notebook_Studio_Phase6_Checksums.sha256` | every deliverable and anchor |
| Phase 6 guard | `tests/phase6-final-package.spec.js` | S7-01…S7-08 assertions |

No deliverable contains an unresolved placeholder token; the guard scans for one. A blocked check is
reported as blocked with environment detail, never as a pass.

## 10. Gate G6 map (S7-08)

Gate G6 (`notebook_studio_remediation_plan.md` §9): no unresolved P0 source risks, all required
functional and security gates passed in tested environments, regression tests and audit trace each
fix, and all deliverables resolve to their evidence. A blocked required check prevents an
unqualified completion claim.

| Gate G6 element | Evidence | Status |
| --- | --- | --- |
| No unresolved P0 source risks | N01–N05 all `fixed` with tests in §5; audit decisions for G2/G1 | pass (tested scope) |
| Required functional/security gates in tested environments | G0–G5 evidence in §3; full matrix on Chromium + Firefox, `file://` + HTTP | pass (tested scope) |
| Regression tests and audit trace each fix | §5 disposition table + evidence index + 23 spec files | pass |
| All deliverables resolve to evidence | §9 table, checksums, evidence index | pass |
| No blocked check claimed as passed | N16 live Actions `blocked` with detail; WebKit/real services out of matrix | qualified |

**Gate G6 status: DECLARED.** The independent auditor declared it in
`docs/audit/Notebook_Studio_Phase6_Auditor_Decision.md` (commit `a08b38a`) for the tested scope:
the shipped app, Chromium + Firefox on `file://` + loopback HTTP, all S7 rows, the 776-test matrix,
patch reconstruction, checksums and rollback. This report and the implementation record are coder/QA
evidence; the auditor, not the coder or QA, declared the gate. Findings AUD-P6-01…04 are informational
(pre-existing whitespace outside Phase 6; nested N13/N15 deferrals and the N16 blocked sub-check; the
process-control nature of S7-08; and the post-decision alignment).

## 11. Carried limitations and non-claims

- No full WCAG/AT conformance claim: accessibility is the tested DOM subset (names, roles, keyboard,
  focus, live regions, tested AA contrast, 360/768 layout).
- No security guarantee beyond the tested matrix: sandbox isolation, CSP coercion and sanitizer
  fail-closed are verified for the synthetic fixtures; WebKit and unknown browsers are not tested.
- No offline-execution claim: CDN dependencies may be required on first load; a missing CodeMirror is
  detected and reported.
- Real Pyodide/matplotlib/sql.js, real OS pickers and permissions, and true CDN-denied operation are
  represented by labelled doubles or fail-closed checks, not live services.
- Live GitHub Actions execution is environment-blocked; the workflow file and equivalent local
  commands are verified.
- SRI and a top-level CSP are documented as not adopted (portability under `file://`); the inventory is
  pinned and no blanket dependency upgrade was made.
- Mermaid/MathJax rendering is not implemented (separate approval required).
- Phase 6 audits the frozen candidate; it does not add runtime behavior or re-open prior phases.
