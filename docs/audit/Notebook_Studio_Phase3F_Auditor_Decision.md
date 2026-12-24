# Notebook Studio — Phase 3 P3-F independent auditor decision and Gate G3 declaration

Auditor: independent (spawned reviewer; not the P3-F coder and not QA/QC). Date: 2026-12-03.
Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`b0216b098c10a7807a3baa87e5f45cba4c18ed39` ("QA/QC (independent): Phase 3 P3-F guard closure"),
working tree clean at the start and end of the review (apart from this report). Chain reviewed:
`9b1e28c` (`origin/wp/phase1`, Phase 2 complete, Gate G2) -> P3-A (`bdf1d13`, QA `a4ea19e`,
auditor `5b9e7a5`) -> P3-B (`e76840c`, QA/remediation, auditor `c5b3f51` + amendment `af70cd3`) ->
P3-C (`97d8753`, QA/remediation, auditor `f215900` + amendment) -> P3-D (`51065de`, QA
`a224076`/`7bbcf12`, auditor `343d04c` + amendment `2a5c4b9`) -> P3-E (`68d0841`, QA `3416c4c`,
auditor `e96c7af`) -> P3-F (`007f7f0` addendum, `29bb72a` package, `88c5d04` QA, `14c5fc2`/`c9cb1ef`
QA remediation, `b0216b0` QA closure).

Governing documents read in full, not modified: `notebook_studio_remediation_plan.md` §6 and Gate G3;
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` (P3-A spec and §13–§17 addenda);
`docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` §§1–6 (change registers,
negative-control tables, final evidence, G3 evidence map); `docs/security/Notebook_Studio_Trust_Model.md`
(Phase 3 section); `docs/audit/Notebook_Studio_Phase3_QAQC.md` and the Phase 3B/3C/3D/3E/3F QA/QC
reports; the Phase 3, 3B, 3C, 3D and 3E auditor decisions; and the Phase 3 cycle-log entries.

**P3-F decision: APPROVE WITH FINDINGS.**

**Gate G3: DECLARED** — for the exact scope and limitations in §8. The declaration is made here by
the independent auditor and not by the coder or QA.

> P3-F is documentation/test-only and keeps the frozen application identity. The static guard package
> is real (6/6), every required regression and the full **520/520** matrix are green, the five
> byte-exact pre-batch controls reproduce their recorded classifications, and the representative
> mutants are caught by their intended rows. Three **Informational** guard-sensitivity findings remain;
> none is an application defect and none blocks P3-F or G3. The accumulated P3-A…E runtime evidence
> satisfies the plan's Gate G3 clause for the committed Chromium + Firefox (`file://` + loopback HTTP)
> matrix, with the documented retention/runtime limits.

---

## 1. Decision and findings

### 1.1 P3-F (static guards, documentation, final package): APPROVE WITH FINDINGS

The submission implements handoff §17 without changing the application:

- `tests/phase3-f-static-guards.spec.js` adds S4-31 (Phase 3 source invariants), S4-32 (Phase 3 spec
  hygiene) and S4-33 (record identity and Phase 3 documentation consistency).
- `docs/security/Notebook_Studio_Trust_Model.md` gains the Phase 3 section (§5) and the documented
  limits; record §6 and the cycle log gain the final evidence and G3 evidence map.
- The application is byte-identical to the P3-E final (blob
  `511778be5308db66320b0b2dc98784a6daf71412`, SHA-256
  `1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`, 210,242 CRLF bytes, 5,270
  CRLF pairs, 5,271 lines). `git diff 31d07ae..HEAD -- scripts/notebook-studio.html` is empty.

I reproduced the static rows 6/6, all Phase 3 and Phase 2 suites, the full 520-test matrix at four
workers, the 30/30 static stability, rollback, `--list`, inline syntax, spec parsing and diff check.
For P3-F I independently reproduced the same six-count package claimed by QA. No application,
storage, schema, export, Studio Bus, worker, persisted-field or test-hook change is present.

### 1.2 Findings (all Informational, non-blocking)

- **AUD-P3F-01 — S4-33's G3-status guard is not scoped to the current record section.** The required
  `G3 remains undeclared` anchor is satisfied by the historical P3-C/D/E sections (record lines
  365/493/653), so a §6-only paraphrase declaration (for example changing the §6 status to
  `Gate G3 is DECLARED`, without the literal `G3: DECLARED`) still leaves S4-33 green. Probe S5
  reproduced this (3 passed). The exact `G3: DECLARED` lock and the trust-model auditor-only sentence
  are enforced (probes S4/S6 fail), and the committed documents are accurate and undeclared as of
  P3-F. The two `disposeOutput(...)` assertions in S4-31 are also global substrings, not call-path
  scoped. Recommendation (test-only follow-up): match a case-insensitive `declared|not declared`
  status inside §6 and scope the clear-path disposal assertions. No live application or documentation
  defect.
- **AUD-P3F-02 — S4-15 does not behaviorally distinguish removal of `.slice()` alone.** A mutant that
  changes only `const snapshot = nb.cells.slice()` to `const snapshot = nb.cells` still passes S4-15
  4/4, because `deleteCell` rebinds `nb.cells` to a filtered array, so the old reference remains a
  snapshot and the current-array membership check still counts the deleted cell as skipped. The true
  live-array loop mutant (`nb.cells.length`/`nb.cells[i]` as the iteration source) fails S4-15 4/4
  with `All 3 cells executed!` instead of `2 of 3 cells executed (1 skipped)`; S4-31 catches the
  `.slice()` removal statically. The app is correct; this is a test-sensitivity nuance, not a
  P3-F regression.
- **AUD-P3F-03 — S4-32's self-inclusion does not cover a `.only` placed in the guard file itself.**
  S4-32 now scans `phase3-f-static-guards.spec.js` and catches a fixed sleep in it (probe S8: S4-32
  fails), but a real `test.only(...)` in that same file makes Playwright run only the marked probe,
  so S4-32 is skipped and cannot report it (probe S7: 1 passed, S4-32 not run). CI `forbidOnly` is
  the effective backstop; the committed spec contains no `.only`. QA-P3F-03 is closed for the
  fixed-sleep case; this `.only`-in-itself case remains a documented guard limit.

No finding changes the application, the test results or the gate evidence. All three are test/document
guard limits.

### 1.3 Scope of this decision

This report decides P3-F, closes the P3-F QA findings on independent evidence, and makes the final
Gate G3 decision. It does not re-open P3-A…E or edit their reports. It records the final API/app
identity only.

---

## 2. Method and commands (independently re-derived, not trusted from the record)

Read the plan, handoff, record, trust model, all Phase 3 QA/auditor reports and the cycle log. Then:

1. Re-derived the app identity from the working tree and Git (`git rev-parse HEAD:...`,
   `git hash-object` with filters, SHA-256 over the CRLF bytes, CRLF/line counts), and reconstructed
   the LF blob to confirm the recorded blob hash.
2. Inspected the complete cumulative `9b1e28c..HEAD` app diff hunk by hunk (25 hunks, +515/−117) and
   the `31d07ae..HEAD` commit-range diff; searched it for storage/schema/export/Bus/worker/persisted
   fields and app test hooks.
3. Read `tests/phase3-f-static-guards.spec.js` against handoff §17.2/§17.3 and read the app call sites
   it names; read all phase3 specs for `.skip`/`.only`/`fixme`/fixed sleeps and for exact assertions.
4. Ran every suite sequentially in a quiet window (no concurrent browser suite), Chromium + Firefox,
   `--workers=4` for the full matrix, with fresh Playwright contexts and synthetic storage:
   static guards, P3-A, P3-B, P3-C, P3-D, P3-E, P2-B, P2-A, static stability, rollback, full matrix,
   `--list`, inline syntax, `node --check` on all specs/helpers, and `git diff --check`.
5. Re-ran the five required byte-exact negative controls with `NB_APP_PATH`:
   `notebook-studio-pre-p3.html` (blob `df4aeb87…`), `pre-p3b` (`2c130ab9…`), `pre-p3c`
   (`cbccf97a…`), `pre-p3d` (`1ac6fd30…`) and `pre-p3e` (`43b84e3a…`), all hash-verified before and
   after. Recorded the exact per-row classifications and the documented locks.
6. Built single-hunk `%TEMP%` app copies for the representative runtime mutants and a throwaway repo
   copy (tests/docs/scripts + `node_modules` junction) for the static/document mutants. The repository
   app, tests, docs, fixtures and controls were never mutated. Two preliminary mutant invocations
   (an invalid comma-separated `--project` list and static rows run through `NB_APP_PATH`, which the
   static spec ignores) were discarded; only the corrected runs are reported in §7.
7. Re-hashed the app and all five controls after the work; the working tree contains only this report.

All browser runs below were first attempts in a quiet window. `retries` is 0 outside CI; no timeout,
flake, skipped test or socket error is counted as a pass. The logs contain no `retry #`,
`ERR_SOCKET`/`ERR_CONNECTION` or unexpected page-error line. The only 60 s polls that occur are the
intended negative-control/mutant stalls (recorded as failures).

### 2.1 Exact counts

| Check | Result |
| --- | --- |
| P3-F static guards (3 rows × Chromium/Firefox) | **6/6 passed** (0.7 s) |
| P3-A `phase3-determinism.spec.js` | **28/28 passed** (21.3 s) |
| P3-B `phase3-b-pyodide-queue.spec.js` | **24/24 passed** (18.3 s) |
| P3-C `phase3-c-run-all.spec.js` | **28/28 passed** (19.0 s) |
| P3-D `phase3-d-retention.spec.js` | **32/32 passed** (40.4 s) |
| P3-E `phase3-e-runtime-limits.spec.js` | **20/20 passed** (16.2 s) |
| P2-B `phase2b-js-isolation.spec.js` | **66/66 passed** (29.0 s) |
| P2-A `phase2-security` + `phase2-qa-strengthening` | **82/82 passed** (30.4 s) |
| Full committed matrix, both projects, `--workers=4` | **520/520 passed** (5.7 m) |
| Static stability, P3-F `--repeat-each=5` | **30/30 passed** (2.3 s) |
| Rollback compatibility | **2/2 passed** (4.9 s) |
| `npx playwright test --list` | **520 tests in 12 files** (260 Chromium / 260 Firefox; 254 `file://`, 254 HTTP, 12 origin-neutral) |
| `node tests/check-inline-syntax.mjs` | **OK (167,058 chars)** |
| Spec/helpers parse (`node --check`, 13 files) | **0 failures** |
| `git diff --check` | **exit 0, clean** |

The full matrix is 5.7 minutes at four workers; no other Playwright process ran during it. The
origin-neutral 12 are 2 rollback + 2 S3-12 + 2 S2-12 + 6 static rows. The phase-level stabilities
were reviewed as recorded and are consistent with the unchanged app and green regressions: P3-A
140/140, P3-B 120/120, P3-C 140/140, P3-D 160/160 and P3-E 100/100 (`--repeat-each=5` each).

---

## 3. Identity and diff confinement

### 3.1 Final identity (independently re-derived)

| Artifact | Git blob (LF) | SHA-256 (CRLF working tree) | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| Pre-P3 baseline `9b1e28c` | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` | `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225` | 192,430 | 4,872 | 4,873 |
| **Final branch `b0216b0`** | **`511778be5308db66320b0b2dc98784a6daf71412`** | **`1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`** | **210,242** | **5,270** | **5,271** |

`git rev-parse HEAD:scripts/notebook-studio.html` and `git hash-object` (with the repository's
filters) both give `511778be…`; the LF object is 204,972 bytes. The CRLF working tree has 5,270 CRLF
pairs and no lone LF; `(... -split "\n").Count` is 5,271 because the file begins with `<` and ends
without a trailing newline. SHA-256 over the 210,242 working-tree bytes is `1976EFE2…`. The baseline
row was re-derived from `git cat-file blob 9b1e28c:scripts/notebook-studio.html`
(187,558 LF bytes, blob `df4aeb87…`, CRLF expansion 192,430 bytes / `A5CE0B98…`). All five control
files re-hash to their recorded blobs after the runs.

### 3.2 No application change in P3-F

`git diff 31d07ae..HEAD -- scripts/notebook-studio.html` exits 0 (empty). The P3-F range
`31d07ae..HEAD` touches only:

- `docs/audit/` (the P3-D amendment, P3-E decision, P3-F QA report),
- `docs/remediation/` (handoff §17, record §6, cycle log),
- `docs/security/Notebook_Studio_Trust_Model.md`,
- `tests/phase3-f-static-guards.spec.js`.

The final app identity is therefore the P3-E + P3-D-residual build, not a P3-F build.

### 3.3 Cumulative Phase 3 diff is confined to its scope

`git diff 9b1e28c..HEAD -- scripts/notebook-studio.html` is **+515/−117 in 25 hunks (632 changed
lines)**. The hunks are confined to:

| Area | Change |
| --- | --- |
| Pyodide loader and queue (~1661–1812) | 30 s loader timer; one `pyodideQueue`; loader failure clears its promise; no sink assigned by the loader. |
| Output context / run ownership (~1812–1904) | `createOutputContext(..., isLive)`; per-write ownership predicate; Markdown view dblclick state. |
| Cell model / prompts (~2144) | transient `__runGen`/`__runState`/`__runNotebookId`/`__runSource`; `promptTextFor`. |
| Render / teardown / clear (~2819–3045) | `disposeCellInstance`, `disposeOutput`, disposal before clear, durable running/failed state, Markdown source gate, Clear Output/All invalidation. |
| `runCell` / `commitRun` (~3170–3232) | generation, notebook, membership, instance and source checks; counter/log/save only on commit; rerender replay. |
| Python / SQL (~3232–3440) | queued `executePython`; `SQL_ROW_LIMIT = 500` render cap + note; `resetSqlDatabase`. |
| JS realm (~3471–3868) | 10 s per-run host timer; `markJsRunnerDead(reason)`; fail-closed later runs; single frame kept. |
| JSON/YAML/Markdown failures (~3980–4021) | render once, then throw `__rendered` so run-all counts the failure. |
| Run-all (~4021–4112) | snapshot `nb.cells.slice()`, five truthful summaries, Stop/`Shift+F5`, notebook-change stop. |
| Inspector / installer (~4439–4539) | inspector sequence; both share the Pyodide queue. |
| Palette (~5064) | adds **Reset SQL Database**. |

No hunk touches `np_notebook_state`, `np_notebook_state_recovery`, `gemini_studio_bus`,
`gemini_studio_transfer_queue_v1`, `schemaVersion`, `toPersistedCell`, save/load/import/export shapes,
recovery/autosave, Studio Bus or transfer behavior, the single JS runner frame, the `BroadcastChannel`,
a worker, a dependency, or a persisted field. `toPersistedCell` still emits only
`id/type/language/content/executionCount`. The app contains no `window.__nb*` test hook (the only
`__nb_content__` strings are the generated HTML-preview document; the static guard's regex does not
match them). This is the same conclusion for the P3-E diff, extended through P3-D's Markdown gate.

---

## 4. P3-F static-guard review

The three rows are genuine source/document locks, not runtime substitutes:

- **S4-31** asserts `disposeCellInstance`/`disposeOutput` exist; `disposeCellInstance(inst)` precedes
  `cellInstances.clear()` inside the `renderCells` window; both `disposeOutput(...)` call forms exist;
  the commit window contains the generation check, the source-change check and the `__rendered`
  duplicate-log guard; `runCell` returns `commitRun`; `createOutputContext(outputEl, inst, isLive)`
  and the call-site `createOutputContext(inst.outputEl, inst, isLive)` are present; `nb.cells.slice()`
  and all five run-all summary strings are present; `runPyodideExclusive`, the 10 s/30 s/500 constants,
  **Reset SQL Database** and `hasMarkdownSource` exist; `data-nb-js-runner` and
  `new BroadcastChannel(` occur exactly once; no `window.__nb*`, `.skip(` or `.only(` is in the app.
- **S4-32** scans every `tests/phase3-*.spec.js` (including itself, using dynamically built forbidden
  literals) for `.skip(`, `.only(`, `test.fixme` and `waitForTimeout(`.
- **S4-33** computes the app's CRLF SHA-256, LF git blob and comma-formatted byte/CRLF/line counts and
  requires them in the record; requires the trust model to carry the Phase 3 coverage markers and the
  auditor-only G3 sentence; requires `G3 remains undeclared` in the record and rejects the literal
  `G3: DECLARED` in both documents; requires the handoff §13/§17 addenda.

The rows are text locks, not semantic proofs; the runtime P3-A…E rows are the primary behavioral
evidence. The three findings in §1.2 are exactly the places where the locks are narrower than the
§17.3 wording. The committed documents are accurate: the record/trust model state G3 undeclared as of
P3-F, and no document claims a premature declaration.

---

## 5. Negative controls (independently reproduced)

All five controls were run whole-spec, Chromium + Firefox × `file://`/HTTP, against byte-exact
pre-batch files. Results match the record/QA classifications; no control row was weakened to pass.

| Control file | Blob | Result | Classification |
| --- | --- | --- | --- |
| `notebook-studio-pre-p3.html` (pre-P3-A) | `df4aeb87…` | **28 failed / 0 passed** | All seven rows fail on all four combinations: S4-01/03/04a/04b/06 `[2]` vs `[1]`; S4-02 `[ ]` (60 s prompt poll); S4-05 `[1]` with stale `OLD`. |
| `notebook-studio-pre-p3b.html` (pre-P3-B) | `2c130ab9…` | **20 failed / 4 passed** | S4-07/08/09/11/12 fail all four; S4-10 passes all four as the documented loader-failure regression lock (handoff §13.3). |
| `notebook-studio-pre-p3c.html` (pre-P3-C) | `cbccf97a…` | **28 failed / 0 passed** | Legacy `All cells executed!` (no count), false success, live-array skip, no Stop/cancel, swallowed JSON/YAML/Markdown failures; no pre-green row. |
| `notebook-studio-pre-p3d.html` (pre-P3-D) | `1ac6fd30…` | **4 failed / 28 passed** | S4-25 fails on all four (Markdown visibility not modelled); S4-20/21/22/23/24 are pre-green bounds because P3-A already detached/removed, and S4-25b/25c are pre-green because the P3-C app never hides the editor (handoff §15.3). |
| `notebook-studio-pre-p3e.html` (pre-P3-E) | `43b84e3a…` | **16 failed / 4 passed** | S4-26/27/28/29 fail all four (no reset, no cap, no JS timeout, no loader timeout); S4-30 passes all four as the documented pending-Python lock (handoff §16.3). |

The passing rows are exactly the locks the binding handoff declares; the failing rows carry the
intended exact symptoms. The controls remained blob-identical before and after (re-hashed in §3.1).
No `.skip`/`.only`/retry exists in any control run.

---

## 6. Independent mutants and guard probes

All app mutants are single-hunk `%TEMP%` copies of the final app, run through `NB_APP_PATH`; static
row mutants were run in a throwaway repo copy because S4-31…S4-33 intentionally read the repository
file, not `NB_APP_PATH`. `n/4` means both browsers × both origins.

### 6.1 Runtime mutants (app behavior)

| ID | Mutation | Rows | Result | Caught by / exact observation |
| --- | --- | --- | --- | --- |
| M1 | remove the `cellData.__runGen !== myGen` commit gate | S4-01 | **4/4 failed** | `[2]` vs `[1]` — both generations commit. |
| M2 | de-queue `runPyodideExclusive` (`return task()` instead of the chain) | S4-07 | **4/4 failed** | Log order `START A, START B, END B, END A` vs `START A, END A, START B, END B`. |
| M3 | remove the `mySeq !== inspectorSeq` render guard | S4-11 | **4/4 failed** | `OLDVAR` rendered (`Expected false / Received true` on the never-rendered assertion). |
| M4a | remove only `.slice()` (`snapshot = nb.cells`) | S4-15 | **4/4 passed** | Runtime-equivalent because `deleteCell` rebinds `nb.cells`; S4-31 catches the source change (§6.2). See AUD-P3F-02. |
| M4b | true live-array loop (`nb.cells.length` / `nb.cells[i]`) | S4-15 | **4/4 failed** | `All 3 cells executed!` vs `2 of 3 cells executed (1 skipped)`. |
| M5 | bypass the failure-summary branch | S4-14 | **4/4 failed** | `All 3 cells executed!` vs `1 of 3 cells failed`. |
| M6 | remove `if (state.cancelled) break` | S4-17 | **4/4 failed** | `Run all cancelled after 2 of 2 cells` vs `1 of 2`; B ran. |
| M7 | remove `&& runAllState` from the `Shift+F5` handler | S4-19 | **4/4 failed** | Idle `defaultPrevented` true vs false. |
| M8 | remove `editor.off('change', handler)` | S4-20 | **4/4 failed** | **150** stale handlers vs 0. |
| M9 | remove `&& hasMarkdownSource` | S4-25c | **4/4 failed** | Editor `display: none` vs `block` after the rerender. |
| M10 | `SQL_ROW_LIMIT = 10000` | S4-27 | **4/4 failed** | **600** rows vs 500 (and no note). |
| M11 | remove the **Reset SQL Database** palette entry | S4-26 | **4/4 failed** | `closed = 0` vs 1. |
| M12 | replace the JS per-run `setTimeout` with a far-future timer | S4-28 | **2/2 failed** (Chromium) | Stays `[*]` after `fastForward(10000)`. |
| M13 | keep the timeout rejection but remove `markJsRunnerDead(...)` | S4-28 | **2/2 failed** (Chromium) | Second run `[1]` vs `[!]` dead. |
| M14 | replace the Pyodide loader timer with a far-future timer | S4-29 | **2/2 failed** (Chromium) | Stays `[*]` after `fastForward(30000)`. |

### 6.2 Static/document mutants (throwaway repo copy)

| ID | Mutation | Result | Caught by / exact observation |
| --- | --- | --- | --- |
| M15 | remove `disposeOutput(outputBox)` from per-cell clear | **S4-31 failed** | Missing `disposeOutput(outputBox)` (S4-33 also fails because the copied app identity no longer matches the record; collateral, not the guard under test). |
| M4a | remove only `.slice()` | **S4-31 failed** | Missing `const snapshot = nb.cells.slice()`. |
| M16 | pass `null` for `isLive` at the runCell call site | **S4-31 failed** | Missing `createOutputContext(inst.outputEl, inst, isLive)` (QA-P3F-01 closure probe). |
| M17 | remove `data-nb-js-runner` marker | **S4-31 failed** | Runner marker count 1 expected / 0 received. |
| M18 | rename `hasMarkdownSource` away | **S4-31 failed** | Missing `hasMarkdownSource`. |
| S1 | add `.only` to a Phase 3 spec | **S4-32 failed** | `.only(` in `phase3-e-runtime-limits.spec.js`. |
| S2 | add `waitForTimeout(` to a Phase 3 spec | **S4-32 failed** | Fixed sleep detected. |
| S3 | change the record app blob | **S4-33 failed** | Computed blob not found in the record. |
| S4 | add literal `Gate G3: DECLARED` to the record | **S4-33 failed** | Literal `G3: DECLARED` rejected. |
| S5 | change only the §6 status to `Gate G3 is DECLARED` | **S4-33 passed** | Guard limit: the historical `G3 remains undeclared` anchor still satisfies the check. AUD-P3F-01. |
| S6 | replace the trust model with a five-word stub | **S4-33 failed** | Phase 3 coverage marker loop. |
| S7 | add `test.only(...)` to the static guard file itself | **1 passed (probe); S4-32 did not run** | Self-scan limit; Playwright selects only the marked test. AUD-P3F-03. |
| S8 | add a fixed sleep to the static guard file itself | **S4-32 failed** | Self-scan does catch fixed sleeps. |

Every required class — generation/ownership, de-queued Pyodide, no sequence guard, run-all
snapshot/false success/cancel/idle key, teardown/no-off, Markdown source gate, SQL cap/reset,
JS/Pyodide timers, and the static markers — is caught by its intended row. The only non-failures are
the deliberately behavior-equivalent M4a (caught statically) and the two documented guard-limit
probes S5/S7.

---

## 7. Gate G3 assessment

Gate G3 (plan §6, verbatim): *"rapid run/re-run, concurrent Python, tab switches, cell deletion and
50 render cycles cannot misattribute outputs or grow retained detached listeners unboundedly. Pass
exact execution traces and retention checks."*

### 7.1 Clause-by-clause mapping

| G3 clause | Committed evidence | Status |
| --- | --- | --- |
| Rapid run/re-run cannot misattribute | P3-A S4-01 (same-cell re-run: exactly `[1]` and `['SLOW','Out: SLOW-RESULT']`; barrier cell `[2]`), S4-02 (rerender mid-run: result once on the live cell), S4-05 (edit mid-run: `[ ]`/empty, then `[1]`/`NEW`); pre-P3 control 28/28 failed (`[2]`, `[1]` with `OLD`). | **Green** |
| Concurrent Python cannot misattribute | P3-B S4-07 (`START A, END A, START B, END B`; each cell only its own stdout/result), S4-08 (run output pure; three inspector completions; exact `['inspected']`), S4-09 (`42` under serialized shared `__main__`), S4-11 (`BARRIERVAR` only; `OLDVAR`/`NEWVAR` never rendered), S4-12 (`START A, END A, loadPackage, install`); pre-P3-B control 20/4 with S4-10 as the documented loader lock. | **Green** |
| Tab switches cannot leak across notebooks | P3-A S4-03 (nbB `[1]`/`BARRIER`; nbA `[ ]`/empty on return), S4-06 (duplicate `dup` ids: nbB `[1]`/`B`; nbA `[ ]` then `[2]`/`A`); P3-C S4-16 (switch stops the batch; `Run all stopped: notebook changed`); P3-D S4-23 (50 tab-switch/add/delete cycles; one runner frame, one BroadcastChannel). | **Green** |
| Cell deletion/clear cannot commit stale output | P3-A S4-04a (deleted run: `[1]`/`NEXT`, no `SLOW`), S4-04b (Clear Output: no repopulation, `[ ]`, follow-up `[1]`); P3-C S4-15 (deleted pending B: `2 of 3 cells executed (1 skipped)`, prompts/outputs exact); P3-D S4-24 (deleted editors disconnected, handlers detached, survivor editable). | **Green** |
| 50 render cycles cannot grow retained detached listeners unboundedly | P3-D S4-20 and S4-22: after 50 real add/delete cycles, one editor per cell, `staleHandlers = 0`, global listener net growth ≤ 2; S4-21: 50 HTML run/clear cycles keep at most one preview frame, zero after each clear and at the end; S4-23: exactly one runner frame and one BroadcastChannel across 50 switches/cycles. | **Green (bounded accounting)** |
| Exact execution traces | Every P3-A/B/C/D/E row asserts exact prompts, counts, ordered output lines, toast strings, Error Log counts and exact timeout/SQL messages; the control logs record the exact expected/received values (§5) and the mutants reproduce exact deltas (§6). Examples: `[2]` vs `[1]`; `START A, START B, END B, END A`; `All 3 cells executed!` vs `1 of 3 cells failed`; `600` vs `500`; `closed 0` vs `1`; `[*]` after fast-forward vs `[!]`. | **Green** |
| Retention checks | The P3-D 50-cycle rows are real UI operations with harness-only counters (pre-boot CodeMirror `on/off` wrapper, global `EventTarget`/`BroadcastChannel` counters, DOM frame counts). The asserted bounds are exactly the plan's retained-detached-listener concern. This is DOM/wrapper/handler/listener accounting, not heap/GC proof (documented). | **Green; bounded** |
| Runtime limits documented | P3-E S4-26/27 (app-wide SQL scope, reset, 500-row render cap), S4-28 (10 s pending-JS timeout + fail-closed dead realm, single frame), S4-29 (30 s loader + clean retry), S4-30 (pending Python not cancellable; JS still runs; reload clears). The trust model and record state the synchronous-JS/`db.exec`/Python limits. | **Green; documented** |

### 7.2 Cross-cutting checks

- **Ownership is not just prompt text.** `commitRun` checks generation, notebook id, cell membership,
  live instance identity and the source snapshot; `createOutputContext(..., isLive)` blocks every
  streamed write when ownership is lost. M1 and M16 show the commit gate and call-site guard are both
  live; the P3-A control fails with counter leaks/cross-writes.
- **Python serialization is at the API boundary.** The queue/ownership code is app code; the rows use
  a labeled queue-aware Pyodide double. M2/M3 prove the rows fail when the queue or sequence guard is
  removed. Real Pyodide/matplotlib remain outside (§8).
- **Run-all is snapshot-based and truthful.** The five summary strings are asserted; the pre-P3-B
  control produces the legacy `All cells executed!`; M4b/M5/M6/M7/M11 show the snapshot, failure,
  cancel and Stop paths are falsifiable. S4-13 is a baseline lock and still fails the pre-P3-C app
  because the legacy toast lacks the count.
- **Retention is measured on the final app, not inferred.** S4-20/21/22/23/24 are pre-green on the
  P3-C control because P3-A already introduced the teardown and the frame/channel invariants; the
  handoff documents them as bounds/locks. The P3-D observable delta is Markdown visibility (S4-25
  fails on the control). M8 shows the stale-handler bound is sensitive (150 vs 0).

### 7.3 Documented limits (weighed, not treated as gate failures)

- No heap snapshot/GC proof; retention is live editor/wrapper/handler/global-listener/frame
  accounting. Reference nulling and the explicit wrapper-removal line are code-reviewed/defensive
  (container clear is the effective removal).
- No CPU or memory cap. A **synchronous** JS infinite loop blocks the shared renderer thread, so the
  host timer cannot fire; P3-E closes only pending/never-settling JS runs and the loader. This is
  outside Gate G3's misattribution/retention clause and is documented.
- Python and SQL are not cancellable and have no hard timeout. A pending Python run keeps `[*]` and
  blocks later Pyodide work through the P3-B queue (JS cells stay responsive). `db.exec` is
  synchronous; the SQL cap bounds rendering only.
- Shared app-wide scope: one Python `__main__`, one sql.js database, one JS sandbox realm. Stale
  Python/SQL/JS side effects are not undone; the queue removes the concurrent sink/race class only
  (AUD-P3A-02).
- P3-A's switch-away-and-back policy is identity-based: a pending run may commit if the same notebook,
  cell object, live instance and source are current again (AUD-P3A-01). This is deliberate and does
  not misattribute output; a stricter switch epoch was not required for G3.
- A late Pyodide loader success after the 30 s timeout may still set the instance (and with a retry, a
  second instance); the status badge can remain "Load timed out" while Python is usable. Documented,
  not a correctness failure.
- Real Pyodide/matplotlib/sql.js are labeled doubles in the committed matrix; WebKit, native pickers
  and real CDN-denied modes remain outside, as in Phase 2.
- Static guards are token locks, not semantic proofs; the three P3-F findings are the known edges.

None of these permits output misattribution or unbounded growth of retained detached listeners in the
tested matrix; each is either outside the G3 clause or an explicitly documented non-goal/limit.

---

## 8. Gate G3 declaration

**Gate G3 is DECLARED.**

Scope of the declaration:

- **Application:** `scripts/notebook-studio.html`, blob
  `511778be5308db66320b0b2dc98784a6daf71412`, SHA-256
  `1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`, 210,242 bytes / 5,270 CRLF
  pairs / 5,271 lines, at branch `wp/phase1` HEAD `b0216b0`.
- **Environment:** committed Chromium + Firefox matrix on `file://` and loopback HTTP, fresh browser
  contexts, synthetic storage, the repository's Playwright configuration (120 s per-test budget,
  `--workers=4` for the full matrix).
- **Behavioral scope:** the Phase 3 work for N06/N07/N18/N19 in plan §6 — per-cell generation and
  notebook/cell identity, the serialized Pyodide queue/sink/inspector/installer, run-all snapshot and
  truthful failure/cancel/stop policy, teardown/50-cycle retention, SQL scope/reset/render cap, and
  the JS/Pyodide pending-run timeouts — as specified by handoff §4 and §13–§17.
- **Evidence:** P3-A 28/28, P3-B 24/24, P3-C 28/28, P3-D 32/32, P3-E 20/20, P3-F 6/6, P2-B 66/66,
  P2-A 82/82, full matrix 520/520, static stability 30/30, rollback 2/2, `--list` 520/12; the five
  byte-exact controls (§5); the caught mutants (§6). No timeout, flake or skip is counted as a pass.

The declaration **does not** extend to:

- heap/GC-level retention proof; the retention result is bounded DOM/wrapper/handler/listener/frame
  accounting;
- CPU or memory caps, or interruption of a synchronous JS loop;
- Python/SQL cancellation or hard timeouts, or per-notebook Python/SQL isolation;
- real Pyodide/matplotlib/sql.js behavior (the committed rows use labeled API-boundary doubles);
- WebKit, native OS pickers, or real CDN-denied operation;
- any app build other than the blob above, or any browser/origin outside the stated matrix.

**Post-declaration documentation note.** The binding record and trust model still contain the
pre-declaration wording that P3-F's S4-33 requires (`G3 remains undeclared`; "declared only by the
independent auditor"). This report is the authoritative declaration; the record/trust-model status
line and the S4-33 anchor should be updated in a **docs/test-only follow-up** (this audit's mandated
deliverable is only this decision file). Until then S4-33 continues to pass on the historical wording
(AUD-P3F-01). This does not change the gate status or any behavioral evidence.

---

## 9. QA-closure table

| Finding | Claimed closure | Independent verification | Status |
| --- | --- | --- | --- |
| QA-P3F-01 — S4-31 under-covers §17.2.A (isLive, five summaries, function windows) | `14c5fc2` + `c9cb1ef`: call-site `isLive`, five summaries, function-window scoping | S4-31 lines 46–53 assert both `createOutputContext` forms and all five summary strings; the render/commit checks are inside function windows; temp-repo probe M16 (`isLive` -> null) fails S4-31 at the call-site assertion. | **CLOSED** (global `disposeOutput` substrings remain a minor scope limit, AUD-P3F-01). |
| QA-P3F-02 — S4-33 does not enforce the documented identity/G3 contract | `14c5fc2`/`c9cb1ef`: CRLF/line counts, six trust markers, auditor-only sentence, reject `G3: DECLARED` | Probe S3 (record blob) fails, S4 (literal `G3: DECLARED`) fails, S6 (trust stub) fails; the committed record/trust model are accurate. Probe S5 (§6-only paraphrase) still passes — the named literal anchors are enforced, the semantic §6 status is not. | **CLOSED for the named findings; residual AUD-P3F-01.** |
| QA-P3F-03 — S4-32 excludes itself | `14c5fc2`: dynamic forbidden literals, scan includes the guard file | Probe S1/S2 (`.only`/fixed sleep in another Phase 3 spec) fail S4-32; S8 (fixed sleep in the guard itself) fails S4-32; S7 (a real `.only` in the guard itself) suppresses S4-32 and runs only the probe. | **CLOSED for fixed sleeps; residual AUD-P3F-03 for `.only`-in-itself.** |
| P3-A QA/auditor findings | `5b9e7a5` + remediation | P3-A 28/28, control 28/28 failed; AUD-P3A-01/02 remain documented policy/scope. | Closed/approved; Gate G3 evidence accumulates. |
| P3-B QA/auditor findings | `af70cd3` amendment | P3-B 24/24, control 20/4, de-queue/no-seq mutants caught; AUD-P3B-01 closed, 02/03 documented non-coverage. | Closed/approved. |
| P3-C QA/auditor findings | amendment | P3-C 28/28, control 28/28 failed; M4b/M5/M6/M7 plus the QA/AUD double-log/idle probes caught. | Closed/approved. |
| P3-D QA/auditor findings | `2a5c4b9` amendment | P3-D 32/32, control 4/28 (S4-25 only); M8/M9 and the prior no-source-gate probes caught. | Closed/approved; AUD-P3D-01/02 closed. |
| P3-E QA/auditor findings | `e96c7af`; docs fixed in `007f7f0` | P3-E 20/20, control 16/4 (S4-30 lock); M10–M14 caught. AUD-P3E-01/02 were documentation-only; the record/trust model now use the corrected identity rows and Python-source wording (the §4.8 "final app blob 408e…" historical wording is contextual, not a gate issue). | Approved with informational findings; no blocking item. |
| P3-F QA verdict | PASS WITH FINDINGS, then PASS after closure | Reproduced static 6/6, full 520/520, stability 30/30, rollback 2/2, list 520/12, inline 167,058, parse/diff clean; the required mutants caught. | **P3-F APPROVE WITH FINDINGS (this report).** |

The P3-F QA report's PASS is consistent with the identity and the independently measured counts. No
QA row was weakened to pass.

---

## 10. Residuals and explicit non-coverage

- Retention is bounded DOM/wrapper/handler/listener/frame accounting, not heap/GC proof; reference
  nulling and explicit wrapper removal are code-reviewed/defensive.
- No CPU/memory cap; synchronous JS still blocks the renderer; Python/SQL are not cancellable; a
  pending Python run blocks later Pyodide work (JS stays responsive); `db.exec` is synchronous.
- Shared app-wide Python `__main__`, sql.js DB and JS sandbox; stale execution side effects remain
  (AUD-P3A-02); switch-away-and-back is identity-based (AUD-P3A-01).
- Real Pyodide/matplotlib/sql.js are labeled doubles; WebKit, native pickers and real CDN-denied
  modes remain outside; no WebKit claim.
- Static guards are text locks; S4-33's G3-status anchor is not §6-scoped; S4-32 self-scan does not
  catch `.only` in itself; S4-15's simple `.slice()`-removal mutant is behaviorally equivalent
  (`AUD-P3F-01..03`).
- Post-P3-F, the record/trust model still say G3 undeclared until a docs-only follow-up updates them
  (this report is the declaration).

---

## 11. Repository state

This review was read-only apart from this report. The app remained blob
`511778be5308db66320b0b2dc98784a6daf71412` / SHA-256 `1976EFE2…` / 210,242 bytes / 5,270 CRLF /
5,271 lines before and after every run; all five control files re-hashed to their recorded blobs;
`git status` showed a clean tree before this report was added. No app, test, handoff, record, cycle
log, trust model, QA report, prior report or fixture was modified. Nothing was pushed, merged, reset,
cleaned, stashed or switched. The only commit is this file:

```text
git add docs/audit/Notebook_Studio_Phase3F_Auditor_Decision.md
git commit -m 'Audit (independent): Phase 3 P3-F decision and Gate G3'
```
