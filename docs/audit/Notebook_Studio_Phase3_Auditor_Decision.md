# Notebook Studio — Phase 3 P3-A independent auditor decision (N06; Gate G3 evidence status)

Auditor: independent (spawned reviewer; not the P3-A coder and not QA/QC). Date: 2026-12-03.
Branch `wp/phase1`. Chain reviewed: `9b1e28c` (Phase 2 complete, `origin/wp/phase1`, Gate G2) →
`b3a6d79` (Phase 3 handoff) → `bdf1d13` (P3-A implementation) → `a4ea19e` (P3-A QA remediation)
→ HEAD `a07db62` (independent QA report). Governing plan:
`notebook_studio_remediation_plan.md` §6 and Gate G3; binding spec:
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` (committed in `b3a6d79`).

Application under review: `scripts/notebook-studio.html`, git blob
`2c130ab9264c6435bb6a6bbec12960d636d62e7e`, SHA-256
`EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285`, 199,845 bytes, 5,024 CRLF
pairs, 5,025 lines — all independently re-derived before and after every run (§3, §11).

**P3-A decision: APPROVE WITH FINDINGS.** Two Informational findings (AUD-P3A-01/02), no blocking
defect, no remediation required to proceed to P3-B.

**Gate G3 status: NOT DECLARED.** P3-A supplies real, independently falsified attribution evidence
for the N06 subset, but G3 also requires concurrent-Python coordination, run-all policy, 50 render
cycles and retained-resource measurement (P3-B..P3-F), none of which is implemented or verified.
The coder and QA did not declare G3 either; this report does not.

---

## 1. Decisions

### 1.1 P3-A (N06): APPROVE WITH FINDINGS

The change implements handoff §4 correctly and completely for N06:

- `runCell` allocates a monotonic per-cell generation, captures the notebook id and exact source,
  sets durable `running` state and clears `outputModel` at start, and returns an outcome.
- `commitRun` drops superseded / view-changed / edited completions without output, prompt, count,
  error-log, save or inspector-refresh effects; only a committed current success advances the global
  counter; failure is durable `[!]` with one error log; the replay after a real structural rerender
  lands once in the live output host.
- `renderCells` derives `[*]` / `[!]` / `[n]` / `[ ]` from transient state, suppresses a stale time
  badge while running, restores output only when not running, and tears down the previous CodeMirror
  wrapper/change handler before rebuilding.
- Per-cell Clear Output and Clear All Outputs invalidate in-flight runs without touching the global
  counter; edits, switches, deletes, rerenders and duplicate ids across notebooks are all discarded
  or applied to the correct cell as specified.

The required matrix is green on the committed Chromium + Firefox × `file://` + loopback-HTTP matrix,
the negative control now fails all 28 runs deterministically, P2-A/P2-B do not regress, and the
storage/export/Studio-Bus/P2-B-runner contracts are untouched (§4). The two findings are narrow
behavioural/scope observations outside the asserted rows; neither reopens attribution of outputs.

### 1.2 Gate G3: NOT DECLARED

G3 (plan §6, verbatim): *"rapid run/re-run, concurrent Python, tab switches, cell deletion and 50
render cycles cannot misattribute outputs or grow retained detached listeners unboundedly. Pass exact
execution traces and retention checks."*

Evidence is accumulating correctly for the first, third and fourth clauses (JS attribution); the
second and fifth are not implemented (concurrent Python is P3-B; 50-cycle/retention is P3-D), and no
retention check exists yet. G3 is therefore **not declared**. Section 9 gives the clause-by-clause
status and the remaining batch scope.

---

## 2. Method and what was re-derived rather than trusted

1. Read the plan §6/Gate G3, the handoff (all sections), the implementation record (including §1.9),
   the QA report (including the §12 remediation addendum), the cycle log, and the prior auditor
   format. Verified the plan is byte-unmodified (`9941b6ba…` at `9b1e28c` and at HEAD), the handoff
   is unmodified since `b3a6d79` (`3baabb2b…`), and the rollback fixture is unchanged
   (`d0dddc01…`).
2. Re-derived the app identity from the working tree and the git object database; reconstructed the
   pre-P3 baseline identity from the byte-exact blob and the temp control copy.
3. Read the complete app diff `9b1e28c..HEAD -- scripts/notebook-studio.html` (186 insertions /
   34 deletions) hunk by hunk, plus the persistence allowlist, export paths, JS-runner boundary and
   the render/restore builders; verified `git diff bdf1d13..HEAD -- scripts/` is empty.
4. Read the P3-A spec line by line, the remediation diff, and the in-cell determinism devices; traced
   the S4-01 barrier through the sandbox runner's actual execution and message-posting code.
5. Re-ran every required evidence command in fresh Playwright contexts on this machine (background
   shell; logs in `%TEMP%\opencode\p3a-*`, `p2a-*`, `p2b-*`, `full-matrix`, `rollback`), including
   the negative control and a targeted S4-01 control repeat.
6. Re-checked QA-P3A-01/02/03 against independent measurements and looked for issues the QA pass did
   not record (findings §8).
7. Re-derived identity and repository state after all runs. No app, test, handoff, record, cycle-log,
   QA report, prior report or rollback fixture was modified by this audit.

Playwright config on this machine: local (non-CI) run, `retries: 0`, `workers: undefined` (10 used),
global 120 s per-test budget. No timeout was ever counted as a pass.

---

## 3. Identity

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| P3-A candidate (HEAD `a07db62`) | `2c130ab9264c6435bb6a6bbec12960d636d62e7e` | `EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285` | 199,845 | 5,024 | 5,025 |
| Pre-P3 baseline `9b1e28c` (CRLF reconstruction) | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` | `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225` | 192,430 | 4,872 | 4,873 |
| Temp control copy (LF, byte-exact blob) | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` | `57C28954CF5E9577DFFE3E7691B1E8137ED3D630496F2C657366219CFF191941` | 187,558 | 0 (LF) | 4,873 by line split |

- `git hash-object scripts/notebook-studio.html` = candidate blob; `Get-FileHash -Algorithm SHA256`
  = candidate SHA; `Length` / CRLF-pair / `Get-Content` line counts match exactly. Re-checked after
  all suites: identical.
- The baseline was reconstructed in memory from the byte-exact LF blob: 192,430 bytes, 4,872 CRLF
  pairs, SHA `A5CE0B98…`. The blob has 4,872 LFs and no trailing newline (`lastByte = 0x3E`), so
  it has **4,873 lines** (4,872 CRLF/newlines + the unterminated final line); the P3-A diff
  (186 − 34 = +152 net) takes 4,873 to the verified 5,025.
- The temp control copy's `git hash-object --no-filters` was `df4aeb87…` (187,558 LF bytes) before
  and after every control run. It is not OS-read-only (`Attributes = Archive`); "read-only copy"
  in the record/QA means the suites only read it. The material guarantee — the hash is unchanged —
  holds; see §10 for the wording nit.

---

## 4. Contract review

### 4.1 Diff confinement

`git diff --numstat 9b1e28c..HEAD -- scripts/notebook-studio.html` = `186 34`. The app hunks are
exactly:

- `createOutputContext`: optional `isLive` ownership predicate evaluated per write; one `outputEl`
  field on the internal context (the §1.3.1 regression fix). Blocks/formatting unchanged.
- `createCell`: four transient fields (`__runGen`, `__runState`, `__runNotebookId`, `__runSource`).
- `promptTextFor`: durable `[*]` / `[!]` / `[n]` / `[ ]` derivation.
- `renderCells`: CodeMirror `off('change')` + wrapper removal before the rebuild; durable
  prompt/button/card state; no stale time badge while running; restore only when not running.
- Per-cell Clear Output and Clear All Outputs: generation invalidation + state/output/count/badge
  reset; global counter untouched.
- `runCell` / `commitRun`: capture, generation, start state, ownership guard, the three stale rules,
  current commit, counter only on a committed current success, one error log on failure, replay
  only after a real output-host replacement, save/inspector only on commit.

No hunk touches output formatting (`Out:`, console prefixes, error blocks, truncation notes),
Markdown sanitization, HTML/CSS preview builders, storage keys, `schemaVersion`, exports, the Studio
Bus, or the P2-B runner protocol. `git diff bdf1d13..a4ea19e -- scripts/notebook-studio.html` is
empty (QA remediation was test/documentation only), and `git diff bdf1d13..HEAD -- scripts/` is
empty. The prior P2 specs, `tests/helpers.js` and `tests/fixtures/` are byte-identical to `9b1e28c`.

### 4.2 Persistence / export / bus contract

- `toPersistedCell` is still the five-field allowlist `id, type, language, content, executionCount`.
  Storage, JSON export and `.nb` serialization all map through it; `.ipynb` is an explicit
  projection; HTML/Markdown exports use `content`/`outputModel`. Therefore `__runGen`,
  `__runState`, `__runNotebookId` and `__runSource` cannot reach storage or exports; `outputModel`
  remains transient. Import (`normalizeCellRaw`) builds a fresh cell record, so a crafted document
  cannot inject run state either.
- Storage keys (`np_notebook_state`, `np_notebook_state_recovery`, `gemini_studio_bus`,
  `gemini_studio_transfer_queue_v1`) and `schemaVersion: 1` are unchanged; the app diff contains no
  reference to them. Studio Bus code is untouched.
- No test-only hooks: there is no `window.__nb*` in the app. The P2-B sandbox `nbVars` is test data
  inside the isolated realm (a P2-B contract), not a host hook.
- Passive render/reopen still never executes; JS still runs only in the single opaque-origin
  `data-nb-js-runner` frame; the P2-B static guard (S3-12) and the behavioural isolation rows are
  green in my runs (§6). The only `new Function(` occurrence remains inside the sandbox bootstrap
  string; no host `eval`/`Function`/`nbVars` path was added.

### 4.3 Scope of the change

The teardown in `renderCells` is the handoff's explicitly allowed P3-D seed ("limited to what is
needed for safe rerenders"). Full instance/iframe/listener retention measurement is not claimed and
is not implemented (P3-D). Python stdout/stderr is still one global sink; concurrent Python
attribution is not claimed (P3-B). Run-all still iterates the live array and reports unconditional
success (P3-C). No execution timeout exists (P3-E).

---

## 5. Test integrity

### 5.1 Rows versus handoff §5

Seven rows (S4-04 split a/b), each on both origins and both browsers: 7 × 4 = 28. Assertions are
exact, not "contains" substitutes:

| Row | Handoff requirement | Actual assertion |
| --- | --- | --- |
| S4-01 | exactly one `Out: SLOW-RESULT`, no duplicate `SLOW`, `[1]`, no error | prompt `[1]`; exact lines `['SLOW','Out: SLOW-RESULT']`; barrier cell `[2]`/`['Out: BARRIER']`; `expectNone` |
| S4-02 | original cell one `Out:`, `[1]`, new cell empty, no duplicate | cell count 2; `[1]`; exact lines; new cell empty; `expectNone` |
| S4-03 | nbA no `Out:`, settled `[ ]`; nbB untouched; no nbB output | nbB release cell `[1]`/`['Out: BARRIER']`; sibling `[ ]`/empty; nbA `[ ]`/empty |
| S4-04a | one cell remains, no `SLOW`, next run `[1]` | cell count 1; `[1]`; `['Out: NEXT']`; no `SLOW`; `expectNone` |
| S4-04b | no output, `[ ]`, no repopulation | `[ ]`; release cell `[1]`/BARRIER; original still `[ ]`/empty |
| S4-05 | no `OLD`, prompt not `[*]`/`[1]`; then `NEW`/`[1]` | `[ ]`/empty; then `[1]`/`['Out: NEW']` |
| S4-06 | nbB no output/`[ ]`; B `[1]`; nbA no output/`[ ]`; A `[2]` | exact prompts/outputs at each step |

No `.skip`, `.only`, `fixme`, retry or conditional pass exists in the P3-A or any other spec.
Local retries are 0; the existing global 120 s budget is test-harness policy, not an assertion
weakening. Every row uses fresh contexts and synthetic storage, `trackErrors(...).expectNone()`,
and the exact prompt/output lines.

### 5.2 The 4 s cell and the release/barrier gates are legitimate determinism devices

- S4-01/S4-02/S4-05 use a 4 s in-cell timer so the user interaction overlaps a pending run. The
  timer lives inside the executed cell; the test's own waits are `expect.poll`/locator waits. No
  fixed sleep was added to the test (the pre-existing `switchToTab` 120 ms editor-rebuild wait is
  reused, not the determinism device).
- S4-03/S4-04a/S4-04b/S4-06 use a release-gated cell (`GATED`): a follow-up cell sets
  `nbVars.__p3aRelease`, waits for `__p3aDone`, then returns. The stale completion is therefore
  posted **before** the follow-up result, making the counter assertion exact without wall-clock
  margins.
- A `GATED` run whose host cell was deleted/cleared/switched still executes in the sandbox and sets
  the flag; the follow-up does not hang. A dropped interaction makes the test fail, never pass.

### 5.3 S4-01 completion barrier — independently traced, sound

The QA-P3A-01 fix is a second cell (`TWO_RUNS_BARRIER`) that returns only when
`nbVars.__p3aRuns >= 2`. I traced the runner rather than accepting the comment:

1. `handleRun` in the sandbox bootstrap builds `new Function("console","nbVars", … async IIFE)`
   and runs each `run` message independently and concurrently; `finish` posts the `result` message
   from the promise continuation (`_Promise_resolve(p).then(finish, …)`).
2. `SLOW` increments `__p3aRuns` immediately before `console.log`/`return`; the result post happens
   in the microtask continuation, before the barrier's next 20 ms timer tick can observe the count.
3. The barrier run is a third run: it leaves only after both increments, so its `finish` posts after
   both `result` messages. All three use the same `MessagePort`, which is FIFO.
4. Fixed app: the first overlapping generation is superseded (no commit); the second commits `[1]`;
   the barrier commits `[2]`. Pre-P3 app: both commit (`[1]`, then `[2]`), so line 177 reads `[2]`.
5. A dropped second click leaves `__p3aRuns < 2`; the barrier never settles and the test fails by
   timeout — there is no vacuous pass.

Observed exactly: fixed `28/28`; control `28/28` failed with S4-01 `4/4` at line 177
(`Expected "[1]" / Received "[2]"`); targeted control repeat `16/16` failed the same way. The old
27/28 sampling window is gone.

### 5.4 `ctx.outputEl` replay path — correct for every reachable case

`createOutputContext` now exposes the captured element; `commitRun` replays
`renderOutputBlocks(currentInst.outputEl, ctx.blocks, currentInst, false)` only when a structural
rerender replaced the output host. The `live=false` argument affects only `html` blocks (the
restore placeholder). HTML and CSS execute synchronously inside `runCell` with no `await` before
commit, so no user event can rerender mid-run for those languages; JS/Python/SQL produce line,
table and plot blocks that render identically with `live=false`. The placeholder path is therefore
unreachable today, matches the handoff pseudocode, and is not a defect — QA's residual is accurate.
The §1.3.1 regression itself is genuinely fixed: the live-HTML-preview rows (P2-A `S2-02`/`S2-10`,
P2-B `S3-08`) are green in my runs, so commits no longer replay through the restore placeholder.

---

## 6. Independent evidence (this machine)

All counts below are from my own runs, `--reporter=list`, Chromium + Firefox, `file://` + loopback
HTTP, fresh contexts, synthetic storage. "file/HTTP" are per-origin test counts; static guards and
the rollback test are not origin-parameterised.

| # | Command | Result | Total | Chromium | Firefox | file | HTTP | Non-origin |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | `npx playwright test tests/phase3-determinism.spec.js --project=chromium --project=firefox` | all green, 23.5 s | **28** | 14 | 14 | 14 | 14 | 0 |
| B | same spec with `NB_APP_PATH` = byte-exact pre-P3 file | **28 failed / 0 passed** (§6.1) | 28 | 14 fail | 14 fail | 14 fail | 14 fail | 0 |
| C | `-g "S4-01" --repeat-each=4` with `NB_APP_PATH` (pre-P3) | **16 failed / 0 passed**, all `[1]` vs `[2]` at line 177 | 16 | 8 fail | 8 fail | 8 fail | 8 fail | 0 |
| D | `tests/phase2b-js-isolation.spec.js` (both projects) | all green, 39.3 s | **66** | 33 | 33 | 32 | 32 | 2 (S3-12) |
| E | `tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js` | all green, 34.7 s | **82** | 41 | 41 | 40 | 40 | 2 (S2-12) |
| F | full matrix `npx playwright test --project=chromium --project=firefox` | all green, 2.6 m, **0** failures/timeouts | **410** | 205 | 205 | 202 | 202 | 6 |
| G | `tests/phase3-determinism.spec.js --repeat-each=5` | all green, 1.5 m, no flakes | **140** | 70 | 70 | 70 | 70 | 0 |
| H | `tests/phase1-rollback.spec.js` | all green, 5.0 s | **2** | 1 | 1 | 0 | 2 | 0 |
| I | `npx playwright test --list` | 410 tests in 7 files | 410 | - | - | - | - | - |
| J | `node tests/check-inline-syntax.mjs` | OK — inline script 1: 156,663 chars | - | - | - | - | - | - |
| K | `node --check` on the spec and the syntax checker | exit 0 / exit 0 | - | - | - | - | - | - |
| L | `git diff --check` | clean (exit 0) | - | - | - | - | - | - |

Attempt note: the full matrix and the 140-run stability pass were clean on their **first** attempt
here; no Firefox 60 s `waitForSelector` boot class or font-CDN `expectNone` noise occurred. That does
not invalidate the record's attempt-level history (401/410, 400/410, 124/140 on earlier attempts):
those are the documented QA-P2A-04/QA-P2B-03 environment classes, and no timeout was converted into
a pass anywhere.

### 6.1 Negative control — exact classification per row and combination

CF = Chromium `file://`, CH = Chromium HTTP, FF = Firefox `file://`, FH = Firefox HTTP. Each cell is
the observed failure.

| Row | CF | CH | FF | FH |
| --- | --- | --- | --- | --- |
| S4-01 | `[1]` expected, `[2]` (line 177) | `[2]` | `[2]` | `[2]` |
| S4-02 | 60 s prompt poll, received `[ ]` | 60 s poll `[ ]` | 60 s poll `[ ]` | 60 s poll `[ ]` |
| S4-03 | `[1]` expected, `[2]` (nbB release cell) | `[2]` | `[2]` | `[2]` |
| S4-04a | `[2]` | `[2]` | `[2]` | `[2]` |
| S4-04b | `[2]` | `[2]` | `[2]` | `[2]` |
| S4-05 | `[ ]` expected, `[1]` (stale `OLD` committed) | `[1]` | `[1]` | `[1]` |
| S4-06 | `[2]` | `[2]` | `[2]` | `[2]` |

Totals: **28 failed / 0 passed**. The handoff minimum ("at least four of six rows must fail") is
exceeded: every row fails in every combination, and the one historical false pass is not
reproducible. The override banner printed in every worker; the temp blob stayed `df4aeb87…`
(187,558 LF bytes) before and after; the control reads only the temp copy and did not modify the app
or the repository.

---

## 7. QA finding closure (independently verified)

| Finding | Status | Independent evidence |
| --- | --- | --- |
| **QA-P3A-01** — S4-01 control could sample between two pre-fix commits (Medium, test-side) | **CLOSED** | Barrier source reviewed and traced through the runner (§5.3); fixed app S4-01 4/4 and matrix 28/28; control 28/28 failed with S4-01 4/4 `[1]` vs `[2]`; targeted control `-g "S4-01" --repeat-each=4` 16/16 failed. No pass remains; a dropped click fails rather than passes. |
| **QA-P3A-02** — record figures (Low, documentation) | **CLOSED** | Baseline is 4,873 lines (4,872 CRLF pairs + unterminated final line); LF form is 187,558 UTF-8 bytes, 4,872 LFs, SHA `57C28954…`; CRLF reconstruction is 192,430 bytes / 4,872 pairs / SHA `A5CE0B98…`; candidate is 5,025 lines. Record §1.4, §1.6.1 and the cycle log now state these, plus both the pre-remediation 27/28 and post-fix 28/28 control observations. All numbers independently re-derived. |
| **QA-P3A-03** — stability conditionally reproducible (Informational, environment) | **NOTED (accurate)** | The record is now explicitly attempt-level (124/140 attempt 1: 10 Firefox boot timeouts + 6 Firefox font-CDN `expectNone` noise, zero assertion/counter failures; 140/140 final). My stability run was 140/140 on its first attempt, consistent with an environment class, not an app race. |

No QA finding was softened: the 27/28 observation remains in the record as history, and the current
28/28 is backed by my own control run.

---

## 8. Findings (AUD-P3A-*)

### AUD-P3A-01 — A switch away and back before the run settles commits (Informational; test/policy coverage)

**Evidence.** `commitRun` (`scripts/notebook-studio.html` 3176–3205) re-resolves at completion:
active notebook id, `nb.cells.indexOf(cellData)`, `cellInstances.get(cellData.id).cellData ===
cellData`, and the live editor text. `renderCells` reuses the same cell objects from `nb.cells`
(2807), and `switchNotebook` (2714–2726) only changes `activeNotebookId` and rerenders. Therefore a
run started in nbA, switched away from, and switched **back** to before it completes still satisfies
all four conditions (same notebook, same cell object, new instance with the same `cellData`, unchanged
source) and commits its result. S4-03 does not exercise this ordering: its nbB release cell waits for
the stale nbA execution to finish while still in nbB, then switches back.

**Assessment.** This is attribution-correct — the output belongs to that cell and unchanged source —
and it matches handoff §4.3's literal guard pseudocode, which is based on current identity rather
than a switch epoch. It does, however, mean "switchNotebook makes completions stale" (handoff §4.5)
is true only while the user is away. No misattribution and no test failure; record it so P3-B/P3-D
can decide explicitly whether a switch should be a hard invalidation epoch. No action required for
P3-A.

### AUD-P3A-02 — A stale run's execution side effects remain outside the commit gate (Informational; documented scope)

**Evidence.** `commitRun` correctly suppresses output, prompt, count, error log, `saveState` and
`updateVariableInspector` for stale runs. But the run has already executed: `executeJavaScript`
writes the app-wide `jsVarSnapshot` from the sandbox result before commit (3801–3805),
`executePython` runs in the shared `__main__`, and `executeSql` uses the single app-wide DB. A
superseded JS run can therefore overwrite the snapshot variable even though its output/prompt are
dropped. The inspector UI is not refreshed by the stale run, and opening/refreshing it re-queries the
sandbox (`requestJsVarsSnapshot`, 4227), which normally overwrites the stale snapshot; it could only
surface if that live request fails or the runner is absent.

**Assessment.** This is the documented app-wide-execution model, not an N06 output-attribution
defect: P3-B owns Pyodide serialization / per-run sinks / inspector sequence, P3-E owns SQL scope and
timeouts, and the handoff carries app-wide Python namespaces as a non-goal. No action required for
P3-A; the wording "no inspector" in §4.3 should be read as "no inspector refresh/commit", which the
implementation satisfies.

### Non-findings checked and cleared

- **Barrier ordering:** sound (§5.3); the control's deterministic 28/28 and targeted 16/16 are the
  runtime confirmation.
- **`ctx.outputEl` replay:** correct for all reachable languages; the `live=false` HTML placeholder
  path is unreachable because HTML/CSS are synchronous (§5.4). Carried as a P3-D/P3-F test item, not
  a defect.
- **Import injection:** `normalizeCellRaw` builds a fresh five-field cell, so crafted `__runState`/
  `__runGen` cannot enter from documents or storage.
- **Duplicate ids within one notebook:** import repairs them (`seenIds`); duplicate ids across
  notebooks are the intended S4-06 case and are handled by notebook/instance identity.
- **Global counter:** advances only for a committed current success; failures, clears and stale runs
  do not consume a count. S4-06's `B [1]` / `A [2]` confirms the documented global sequence.

---

## 9. Gate G3 status — NOT DECLARED

### 9.1 Clause-by-clause

| G3 clause (plan §6) | Status | Evidence / gap |
| --- | --- | --- |
| rapid run/re-run cannot misattribute outputs | **Evidence exists (JS/N06)** | S4-01 exact `[1]`/one-`Out:` trace; barrier orders both completions; 4/4 control falsification; 20 stability repetitions of the row. |
| tab switches | **Evidence exists (JS/N06)** | S4-03 and S4-06: pending run discarded, no cross-notebook output, no counter leak; control `[2]` 4/4 each. Switch-back-before-settle is a recorded nuance (AUD-P3A-01). |
| cell deletion | **Evidence exists (JS/N06)** | S4-04a: deleted run writes nothing and consumes no count; control `[2]` 4/4. |
| concurrent Python | **NOT covered** | Pyodide runs, stdout/stderr sink and inspector are still uncoordinated (P3-B). P2-B S3-11 covers concurrent *JavaScript* attribution only. No Python concurrency evidence exists. |
| 50 render cycles / retained detached listeners bounded | **NOT covered** | `renderCells` now removes the old CodeMirror wrapper and change handler (the P3-D seed), but there is no 50-cycle retention measurement, no iframe/object-URL/listener/instance count bound, and no frame/BroadcastChannel invariant test (P3-D). The G3 retention half is therefore unverified. |
| exact execution traces | **Partial** | Per-row prompt/output traces are exact and falsified; there is no consolidated trace artifact or static-guard package yet (P3-F). |
| retention checks | **NOT covered** | None implemented. |

### 9.2 Assessment

G3 evidence is **accumulating correctly**: P3-A adds the attribution core, the negative control is
now a deterministic falsifier, and the contract/P2 guards did not regress. But G3 is a Phase 3 gate,
not an N06 gate. It cannot be declared until:

- **P3-B:** one serialized Pyodide queue for runs/inspector/installer; unambiguous per-run sink;
  inspector snapshot sequence — plus concurrent-Python attribution traces.
- **P3-C:** run-all snapshot, continue-on-failure with truthful `X of Y failed`, stop/cancel between
  cells, `Shift+F5`, JSON/YAML/Markdown failure propagation.
- **P3-D:** explicit CodeMirror/iframe/object-URL/listener teardown and the 50-cycle retention checks
  (CM instances, iframes, listeners, frame count = 1, BroadcastChannel = 1).
- **P3-E:** SQL scope/reset/row cap, JS execution timeout/termination, Pyodide loader timeout,
  documented Python/SQL limits.
- **P3-F:** static guards, documentation, full matrix, stability, rollback and the auditor package.

No claim outside these is made. G3 remains **NOT DECLARED**.

---

## 10. Residuals, limits and non-coverage

- P3-B..P3-F are unimplemented; no P3-B..F behavior is verified or claimed here.
- Python stdout/stderr still uses one global sink; concurrent Python is not attributed. A stale
  Python run still mutates the shared `__main__` namespace; SQL uses one app-wide DB. These are
  documented scope items (P3-B/P3-E).
- `jsVarSnapshot` can be written by a stale JS run before the commit gate; the inspector re-queries
  on open/refresh, so this is normally overwritten (AUD-P3A-02).
- The `live=false` replay would show the HTML restore placeholder if an HTML/CSS run could outlive a
  rerender; currently unreachable because those languages are synchronous. P3-D/P3-F should pin the
  commit/replay path with a test.
- A failure does not update `lastExecutionTime`, so a rerender after a failure can show the previous
  run's time badge beside `[!]`. This is pre-existing legacy behavior, outside N06, and unchanged by
  P3-A; noted for completeness.
- WebKit, real Pyodide/matplotlib, real sql.js edges, native pickers and true CDN-outage behavior
  remain outside the committed Chromium + Firefox matrix, as in Phase 2.
- Documentation nit: the temp control copy is described as "read-only" in the record/QA, but its
  filesystem attribute is `Archive` (writable). The material claim is verified: its hash was
  unchanged before/after every run. No corrective action needed for the decision, but later records
  should say "used read-only / hash-verified".
- No new persisted field, storage key, schema change, export byte change, Studio Bus change, host
  eval/Function/`nbVars`, or test-only host hook was found.

---

## 11. Repository state after this audit

- HEAD `a07db62`; branch `wp/phase1`; `origin/wp/phase1` = `9b1e28c` (unchanged). No push, merge,
  reset, clean, stash or branch switch.
- Tracked tree clean (`git status --porcelain` empty); `git diff --check` exit 0.
- App after all runs: blob `2c130ab9264c6435bb6a6bbec12960d636d62e7e`, SHA-256
  `EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285`, 199,845 bytes, 5,024 CRLF
  pairs, 5,025 lines. Temp control blob `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`; `NB_APP_PATH`
  unset.
- Plan blob `9941b6ba…`, handoff blob `3baabb2b…`, rollback fixture `d0dddc01…` all unchanged.
- This audit adds only `docs/audit/Notebook_Studio_Phase3_Auditor_Decision.md`. No app, test,
  handoff, implementation record, cycle log, QA report, prior report or fixture was modified.
  `test-results/` is gitignored.

---

## 12. Sign-off

**P3-A (N06): APPROVE WITH FINDINGS.** The implementation matches handoff §4, the asserted rows are
exact and non-vacuous, the negative control is now deterministic (28/28, targeted 16/16), P2-A/P2-B
do not regress, and the persistence/export/Studio-Bus/P2-B contracts are intact. AUD-P3A-01/02 are
Informational observations for later batches; neither blocks P3-B.

**Gate G3: NOT DECLARED.** Attribution evidence for rapid re-run, rerender, tab switch, deletion and
clear is solid for JavaScript/N06. Concurrent Python, run-all policy, 50 render cycles and retained
listener/instance measurement remain unimplemented (P3-B..P3-F); the retention half of G3 has no
evidence yet.
