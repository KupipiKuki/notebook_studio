# Notebook Studio - Phase 3 P3-A QA/QC report (independent review)

Reviewer: independent QA/QC (not the author of the P3-A code). Branch `wp/phase1`, December 3, 2026.
Subject: HEAD `bdf1d13` ("Phase 3 P3-A: per-cell run generations and identity (N06)") on top of
`b3a6d79` (Phase 3 handoff). `origin/wp/phase1` is at `9b1e28c` (Phase 2 complete, Gate G2
declared). Binding spec: `docs/remediation/Notebook_Studio_Phase3_Handoff.md` (committed in
`b3a6d79`); governing plan: `notebook_studio_remediation_plan.md` SS6 and Gate G3 (not modified).

Application under review: `scripts/notebook-studio.html`, git blob
`2c130ab9264c6435bb6a6bbec12960d636d62e7e`, SHA-256
`EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285`, 199,845 bytes, 5,024 CRLF
pairs, 5,025 lines. All of these were independently re-derived (SS3), before and after the test
runs.

**Gate G3 is not declared by this report.** The independent auditor owns that decision. P3-B through
P3-F are not implemented and no P3-B..F behavior is verified or claimed here.

---

## 1. Verdict

**PASS WITH FINDINGS.**

The P3-A application changes are correct and complete for the N06 scope in handoff SS4: per-cell
generations and notebook/cell identity are captured at run start, stale completions are dropped
without output/count/log/save/inspector effects, rerenders keep durable running/failed state and
replay a committed result once, Clear invalidates in-flight runs, and the live-HTML-preview
regression is genuinely fixed (`ctx.outputEl`). The candidate is green on every required matrix:
P3-A 28/28, P2-B 66/66, P2-A 82/82, full 410/410, stability 140/140 on retry, rollback 2/2.

Three findings remain (SS8):

- **QA-P3A-01 (Medium, test-side):** the required negative control is **not** a deterministic
  28/28 falsifier. One of 28 control runs (Chromium / `file://`, S4-01) **passed against the
  byte-exact pre-P3 app**. The row fails 3/4 combinations and fails 6/6 in a targeted repeat, so it
  is sensitive, but the parallel control can sample between the two pre-fix commits. The test has no
  completion barrier.
- **QA-P3A-02 (Low, documentation):** the implementation record / cycle log claim the negative
  control was 28/28 failed. QA observed 27/28. The record's baseline line count (4,547) is also
  inconsistent with its own 4,872 CRLF pairs and the verified 4,873-line baseline. Both figures
  should be corrected (or the barrier added and the control re-run).
- **QA-P3A-03 (Informational, environment):** stability is conditionally reproducible. Attempt 1
  was 124/140 with 16 Firefox-only environment failures (10 boot-budget timeouts, 6 Google-Fonts
  CDN console-noise `expectNone` failures), **zero app assertion/counter failures**; attempt 2 was
  140/140. The coder's "clean, no timeouts" figure is an attempt-level result and should be
  qualified as such.

None of the findings is a blocking application defect. The app change does what the spec requires;
the report does not soften the one control failure.

---

## 2. Scope and method

Reviewed, independently of the coder's summary:

1. The binding handoff (SS4 design, SS5 rows, SS7 commands, SS8 negative control), the P3-A
   implementation record, plan SS6 / Gate G3, and the prior QA report format
   (`docs/audit/Notebook_Studio_Phase2B_QAQC.md`).
2. The complete app diff `9b1e28c..HEAD -- scripts/notebook-studio.html` (not a diff summary), plus
   the persistence/export paths, the allowlist, the JS runner boundary and the restore/preview
   builders.
3. The new spec `tests/phase3-determinism.spec.js` line by line, including assertion exactness,
   `.skip`/`.only`/retry/conditional-pass checks, and the two determinism devices (4 s cell and
   release gate).
4. Every evidence command in a fresh Playwright context, Chromium + Firefox, `file://` + loopback
   HTTP, from `C:\Git\notebook_studio`:
   - P3-A spec; negative control with `NB_APP_PATH`; targeted S4-01 control repeat;
   - P2-B; P2-A (security + QA-strengthening); full matrix; stability `--repeat-each=5`;
   - rollback; `--list`; inline-syntax / spec-parse / `git diff --check`.
5. Two independent adversarial probes beyond the suite: a live-HTML-preview probe that counts
   `.html-preview-frame` and `.output-html-placeholder`, and a fixed-app S4-01 probe that proves the
   forced second click starts a second generation and only the newest commits.
6. Identity and repository state before/after all runs.

Commands were run with background execution because foreground shell calls in this environment
time out. Raw list-reporter logs are in `%TEMP%\opencode\qa-p3a-*.log`. Fresh browser contexts are
Playwright's default per-test context; storage is synthetic and seeded once. No app, test, handoff,
record, cycle-log, rollback-fixture or prior-report file was modified by QA. The only repository
addition is this report.

---

## 3. Application identity (independently re-derived)

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| P3-A candidate (HEAD `bdf1d13`) | `2c130ab9264c6435bb6a6bbec12960d636d62e7e` | `EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285` | 199,845 | 5,024 | 5,025 |
| Pre-P3 baseline `9b1e28c` (CRLF reconstruction) | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` | `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225` | 192,430 | 4,872 | 4,873 |
| Temp negative-control copy (LF, read-only) | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` | `57C28954CF5E9577DFFE3E7691B1E8137ED3D630496F2C657366219CFF191941` | 187,558 | 0 (LF) | - |

- `git hash-object scripts/notebook-studio.html` returns the candidate blob; `Get-FileHash
  -Algorithm SHA256` returns the CRLF-working-tree hash; the byte/CRLF/line counts match exactly.
- The baseline CRLF identity was re-derived by converting the byte-exact blob
  (`df4aeb87...`, 187,558 LF bytes) to CRLF in memory: 192,430 bytes, 4,872 CRLF pairs, SHA-256
  `A5CE0B98...` - matching the record's byte/CRLF/SHA figures. The baseline has **4,873 lines**,
  not the record's 4,547: 4,872 CRLF pairs plus the final unterminated line, and the app diff
  (186 insertions, 34 deletions = +152 net lines) takes 4,873 to the verified 5,025. The record's
  baseline "Lines" cell is wrong; see QA-P3A-02.
- The temp control file's `git hash-object --no-filters` was `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`
  before and after every control run. The control run did not modify it.
- Final re-check after all suites: candidate blob `2c130ab...`, SHA `EFF125...`, 199,845 bytes,
  5,024 CRLF pairs, 5,025 lines; temp blob `df4aeb...`; `git status --porcelain` empty for tracked
  files; `git diff --check` exit 0; `NB_APP_PATH` unset.

---

## 4. Diff scope and contract review

### 4.1 The app diff is confined to run attribution/state/teardown

`git diff --numstat 9b1e28c..HEAD -- scripts/notebook-studio.html` is `186 34`; the commit
`bdf1d13` touches only the app, the new spec, the record and the cycle log (`b3a6d79` is the
handoff). The app hunks are exactly:

- `createOutputContext`: optional ownership predicate (`isLive`) evaluated per write; one new
  `outputEl` field. No change to block construction or formatting.
- `createCell`: four transient fields (`__runGen`, `__runState`, `__runNotebookId`, `__runSource`).
- `promptTextFor`: durable `[*]` / `[!]` / `[n]` / `[ ]` derivation.
- `renderCells`: CodeMirror `off('change')` + wrapper removal before the rebuild; durable
  prompt/button/card state; no stale time badge while running; restore only when not running.
- Per-cell Clear Output and Clear All Outputs: generation invalidation + state/output/count/badge
  reset; global counter untouched.
- `runCell` / `commitRun`: capture, generation, start state, ownership guard, stale rules
  (superseded / view-changed / edited), current commit, counter only on current success, one error
  log on failure, replay only after a real output-host replacement, save/inspector only on commit.

No hunk changes output formatting (`Out:`, console prefixes, error blocks, truncation notes),
Markdown sanitization, CSS/HTML preview builders, storage keys, `schemaVersion`, exports, Studio Bus,
or the P2-B runner protocol/single frame. The `ctx.outputEl` field is the only context-shape change.
The app diff contains no new `eval` / `Function` / host globals; the only `__nb`-looking strings are
the pre-existing `__nb_content__` element id inside the generated preview `srcdoc`, not a host hook.

### 4.2 Persistence and trust contract

- `toPersistedCell` (app lines 2135-2143) is an allowlist of `id, type, language, content,
  executionCount`. `saveState` (2275), JSON export (4084) and `.nb` serialization (4592) all map
  through it. The `.ipynb` export (4055-4064) is an explicit projection (`cell_type`, `metadata`,
  `source`, `execution_count`, `outputs`) and cannot include the new fields. HTML/Markdown exports
  use `content` / `outputModel` only. The recovery envelope preserves a raw previously-stored
  string; it does not add fields.
- Therefore `__runGen`, `__runState`, `__runNotebookId`, `__runSource` never reach localStorage,
  JSON/.nb exports or `.ipynb`. `outputModel` remains transient, as before.
- Storage keys (`np_notebook_state`, `np_notebook_state_recovery`, `gemini_studio_bus`,
  `gemini_studio_transfer_queue_v1`) and `schemaVersion: 1` are unchanged; the app diff contains no
  references to them.
- No test-only hooks were added: there is no `window.__nb*` in the app. The P2-B spec's `window.__ix`
  payload is test data, not an app hook. Tests observe prompts, output lines, cell counts and the
  documented sandbox `nbVars` contract.
- Passive render/reopen still never executes (P2-A 82/82, including the HTML-restore placeholder
  row); JS still executes only in the single opaque-origin `data-nb-js-runner` frame (P2-B 66/66,
  including the forged-message, realm-death, detach and single-frame rows).

### 4.3 The `ctx.outputEl` regression is genuinely fixed

The record's SS1.3.1 regression (every commit replayed through `renderOutputBlocks(..., false)`,
turning a live HTML preview into "HTML preview not restored") is fixed by exposing the captured
element and comparing it with the live instance. Independent probe (file://, synthetic HTML cell,
real Run button, Chromium and Firefox):

```text
chromium prompt=[1] frames=1 placeholders=0 inner=live-html
firefox  prompt=[1] frames=1 placeholders=0 inner=live-html
```

That is one `iframe.html-preview-frame`, zero `.output-html-placeholder`, and the iframe content is
live. The P2-A HTML rows and the P2-B S3-08 HTML-preview row are green in the re-run suites, so the
fix is covered by the existing guards as well as the probe.

---

## 5. Test-quality inspection

### 5.1 Rows versus handoff SS5

| Row | Handoff requirement | Actual assertion (spec line) | Candidate | Pre-P3 control |
| --- | --- | --- | --- | --- |
| S4-01 | one `Out:`, no duplicate `SLOW`, `[1]`, no error | prompt `[1]`; output exactly `['SLOW','Out: SLOW-RESULT']`; `expectNone` (144-161) | pass | `[2]` in 3/4; **one false pass** |
| S4-02 | original cell one `Out:`, `[1]`, new cell empty, no duplicate | cell count 2; prompt `[1]`; exact output lines; cell 1 empty; `expectNone` (167-185) | pass | 60 s poll timeout, received `[ ]` |
| S4-03 | nbA no `Out:`, settled `[ ]`; nbB untouched; no nbB output | nbB release cell `[1]`/`Out: BARRIER`; nbB sibling `[ ]`/empty; nbA `[ ]`/empty (192-224) | pass | `[2]` |
| S4-04a | one cell remains, no `SLOW`, next run `[1]` | cell count 1; `[1]`; `['Out: NEXT']`; no `SLOW` (230-251) | pass | `[2]` |
| S4-04b | no output, `[ ]`, no repopulation | `[ ]`; release cell `[1]`/BARRIER; original still `[ ]`/empty (257-279) | pass | `[2]` |
| S4-05 | no `OLD`, prompt not `[*]`/`[1]` (i.e. `[ ]`); then `NEW`/`[1]` | poll leaves `[*]`, assert `[ ]` and empty; run edited cell, `[1]`/`Out: NEW` (285-305) | pass | `[1]` with stale OLD committed |
| S4-06 | nbB no output/`[ ]`; B `[1]`; nbA no output/`[ ]`; A `[2]` | exact prompts/outputs at each step (311-337) | pass | `[2]` |

No `.skip`, `.only`, `fixme`, retry or conditional pass exists in the spec (or in the other six
specs). Every row uses exact prompt/output assertions, not "contains" substitutes. Errors are
tracked with `trackErrors(...).expectNone()`.

### 5.2 The 4 s cell and the release gate are legitimate determinism devices

The handoff SS5 suggested an 800 ms slow cell. The record SS1.5.1 documents that under parallel load
a switch/delete/clear could arrive after a legitimate completion, so it changed the fixture to:

- a 4 s JS cell for S4-01/S4-02/S4-05, where the interaction must overlap a run with no follow-up;
- a release-gated cell (`GATED`) for S4-03/S4-04a/S4-04b/S4-06, where a follow-up cell sets
  `nbVars.__p3aRelease` and waits for `__p3aDone`, so the stale completion is processed strictly
  before the follow-up result.

These are not sleep-based passes. The test's own waits are `expect.poll`/locator waits; the 4 s
lives inside the executed cell to widen the overlap window; the release gate orders the stale
completion deterministically instead of relying on wall-clock margins. No assertion was changed or
weakened. This is a documented deviation from the 800 ms fixture and is accepted; it increases
runtime but every row stays inside the 120 s per-test budget (the control's S4-02 takes ~1 minute
by design, because the pre-fix result is lost and the prompt poll is 60 s).

### 5.3 The required falsifications

- **S4-02 (rerender mid-run, non-vacuity):** the negative control's re-rendered prompt stays `[ ]`
  and the 60 s prompt poll times out (`Expected pattern ... Received "[ ]"`, helpers line 119), so
  the candidate's replay is doing real work. The candidate replays exactly one set of blocks into
  the new output host; the new cell is empty.
- **S4-05 (stale `OLD` discarded):** pre-fix the stale run commits `[1]` with OLD under the new
  text; candidate settles `[ ]`, empty, then commits `NEW`/`[1]`.
- **S4-06 (duplicate id scoping):** pre-fix the stale nbA run leaks a counter increment, so nbB
  reads `[2]`; candidate reads nbB `[1]`/`Out: B`, then nbA `[ ]`/empty, then nbA `[2]`/`Out:
  SLOW-RESULT`. The negative control failed 4/4 combinations with `[2]`, so the counter scoping is
  exercised, not assumed.
- **S4-01 on the candidate:** the forced real click is not a vacuous no-op. An independent
  fixed-app probe used a cell that increments `nbVars.__starts` at the top and a second cell that
  returns the count. After Run + forced Run and the first cell settling:

```text
chromium cell0.prompt=[1] cell0.lines=["Out: R"] cell1.lines=["Out: 2"]
firefox  cell0.prompt=[1] cell0.lines=["Out: R"] cell1.lines=["Out: 2"]
```

Both runs started (`__starts` = 2), only the newest committed `[1]`, and the next cell received the
next global count `[2]`. The candidate's S4-01 behavior is therefore real; the issue in
QA-P3A-01 is the negative control's sampling, not the app.

---

## 6. Evidence runs (exact counts, re-run by QA)

All commands were run from `C:\Git\notebook_studio`. "file/HTTP" are the `file://` and loopback
HTTP origins. Non-origin rows are the static source guards and the rollback test, which are not
origin-parameterized.

| Command / run | Result | Total | Chromium | Firefox | file | HTTP | Non-origin |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `npx playwright test tests/phase3-determinism.spec.js --project=chromium --project=firefox --reporter=list` | all green | **28** | 14 | 14 | 14 | 14 | 0 |
| Negative control with `NB_APP_PATH` (pre-P3 file) | 27 failed, **1 passed** | 28 | 13 fail / 1 pass | 14 fail | 13 fail / 1 pass | 14 fail | 0 |
| Targeted `-g "@file S4-01" --repeat-each=6` (Chromium, pre-P3) | 6 failed | 6 | 6 fail | 0 | 6 fail | 0 | 0 |
| `npx playwright test tests/phase2b-js-isolation.spec.js ...` | all green | **66** | 33 | 33 | 32 | 32 | 2 (S3-12 static) |
| `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js ...` | all green | **82** | 41 | 41 | 40 | 40 | 2 (S2-12 static) |
| `npx playwright test --project=chromium --project=firefox --reporter=list` | all green, attempt 1 | **410** | 205 | 205 | 202 | 202 | 6 (rollback 2 + S2-12 2 + S3-12 2) |
| Stability attempt 1: `phase3 ... --repeat-each=5` | 124 passed, 16 failed (environment) | 140 | 70 pass / 0 fail | 54 pass / 16 fail | 62/8 | 62/8 | 0 |
| Stability attempt 2: same command | all green | **140** | 70 | 70 | 70 | 70 | 0 |
| `npx playwright test tests/phase1-rollback.spec.js ...` | all green | **2** | 1 | 1 | 0 | 2 | 0 |
| `npx playwright test --list` | 410 tests in 7 files | 410 | - | - | - | - | - |
| `node tests/check-inline-syntax.mjs` | OK: inline script 1, 156,663 chars | - | - | - | - | - | - |
| `node --check tests/phase3-determinism.spec.js` | exit 0 | - | - | - | - | - | - |
| `node --check tests/check-inline-syntax.mjs` | exit 0 | - | - | - | - | - | - |
| `git diff --check` | clean (exit 0) | - | - | - | - | - | - |

Per-browser/per-origin detail:

- P3-A: Chromium 14 (7 file + 7 HTTP), Firefox 14 (7 + 7); file 14, HTTP 14. 28/28 in 22.4 s.
- P2-B: Chromium 33 (16 file + 16 HTTP + 1 `S3-12` static), Firefox 33 (16 + 16 + 1);
  file 32, HTTP 32, static 2. 66/66 in 28.1 s.
- P2-A: Chromium 41 (20 file + 20 HTTP + 1 `S2-12` static), Firefox 41 (20 + 20 + 1);
  file 40, HTTP 40, static 2. 82/82 in 34.0 s.
- Full: Chromium 205 (101 file + 101 HTTP + 3 non-origin), Firefox 205 (101 + 101 + 3);
  file 202, HTTP 202, non-origin 6. 410/410 in 2.1 m on attempt 1 (no boot timeouts).
- Stability attempt 1 (3.3 m): all 16 failures are Firefox. 10 are `page.waitForSelector`
  60,000 ms boot timeouts at `waitForApp` (`helpers.js:232`) - the documented QA-P2A-04 class
  (S4-02/S4-04a/S4-05/S4-06/S4-01/S4-03/S4-04b at `file`, S4-03/S4-04a/S4-05 at HTTP). 6 are
  final `mon.expectNone()` failures caused only by Firefox CORS/download errors for
  `fonts.gstatic.com` (Inter/JetBrains Mono) - the documented QA-P2B-03 console-noise class
  (S4-01 HTTP, S4-04b HTTP, S4-06 file, S4-02 HTTP, S4-04a HTTP, S4-05 HTTP). **No prompt, output
  or counter assertion failed; the six noise tests passed every app assertion before the final
  error check.** Timeouts were not counted as passes.
- Stability attempt 2 (1.4 m): 140/140, 70/70 per browser, 70/70 per origin; no flakes. The
  handoff SS7 instruction to repeat after a timeout was followed.
- Rollback: 2/2 (1 Chromium, 1 Firefox, both HTTP), 4.7 s.

The coder's record reports the full matrix needed 3 attempts because of Firefox boot timeouts; QA's
attempt 1 of the full matrix was clean, which is consistent with an environmental boot-budget flake,
not an app/test regression.

---

## 7. Negative control (required by handoff SS8)

Command (PowerShell):

```powershell
$env:NB_APP_PATH='C:\Users\jmc53\AppData\Local\Temp\opencode\notebook-studio-pre-p3.html'
npx playwright test tests/phase3-determinism.spec.js --project=chromium --project=firefox --reporter=list
Remove-Item Env:NB_APP_PATH
```

The helper's override banner printed in every worker, naming the temp file; the file's blob was
`df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` (187,558 LF bytes) before and after the run. The control
is the byte-exact pre-P3 app, not the candidate.

### 7.1 Classification table

Legend: CF = Chromium `file://`, CH = Chromium HTTP, FF = Firefox `file://`, FH = Firefox HTTP.
Each cell is the observed failure (or pass) and the assertion symptom.

| Row | CF | CH | FF | FH |
| --- | --- | --- | --- | --- |
| S4-01 | **PASS (5.1 s)** | prompt `[2]`, expected `[1]` (line 158) | `[2]` | `[2]` |
| S4-02 | 60 s poll timeout, received `[ ]` (line 119) | 60 s timeout `[ ]` | 60 s timeout `[ ]` | 60 s timeout `[ ]` |
| S4-03 | `[2]` (nbB release cell) | `[2]` | `[2]` | `[2]` |
| S4-04a | `[2]` | `[2]` | `[2]` | `[2]` |
| S4-04b | `[2]` | `[2]` | `[2]` | `[2]` |
| S4-05 | `[1]`, expected `[ ]` (stale OLD committed) | `[1]` | `[1]` | `[1]` |
| S4-06 | `[2]` | `[2]` | `[2]` | `[2]` |

Totals: **27 failed, 1 passed**. The handoff's minimum ("at least four of the six rows must fail")
is met; the task's expectation that every row fail was **not** met in this parallel run.

### 7.2 The one false pass, exactly

- Test: `[chromium] phase3-determinism @file S4-01 N06: same-cell re-run commits only the newest
  generation`, 5.1 s, result `ok 4`.
- Targeted repeat of the same row against the same pre-P3 file:
  `npx playwright test tests/phase3-determinism.spec.js --project=chromium --grep "@file S4-01"
  --repeat-each=6 --reporter=list` -> **6 failed**, every one `Expected: "[1]" / Received: "[2]"`
  at line 158, 5.8-6.1 s each. Temp blob still `df4aeb87...`.
- Mechanism: pre-fix, both overlapping generations commit. The first commit sets `[1]` roughly
  0.8 s before the second sets `[2]`. `waitPromptLeaveRunning` returns when the prompt first leaves
  `[*]` (the first commit already satisfies that), and the very next assertion reads the prompt and
  output in the inter-commit window. Under parallel load that window was sampled once. The pass is
  a sampling race, not evidence that the pre-P3 app protects the cell; the fixed app has no
  intermediate commit, and the independent fixed-app probe (SS5.3) shows both runs start and only
  the newest commits. This is finding QA-P3A-01.

---

## 8. Findings

### QA-P3A-01 - S4-01's negative-control assertion has no completion barrier and can false-pass on the pre-P3 app under parallel load - **Medium** (test-side, non-blocking)

**Evidence.** The required 28-test control returned 27 failed / **1 passed**. The pass is the
Chromium `file://` S4-01 row (`ok 4`, 5.1 s). The same row failed 6/6 in a targeted repeat with
`[2]`, and failed in the other three browser/origin combinations. The 5.1 s duration is consistent
with sampling the ~0.8 s interval between the two pre-fix commits; the failures take ~5.9 s because
they wait for the second commit.

**Mechanism.** `waitPromptLeaveRunning` only requires the prompt to reach a settled `[n]`; on the
pre-fix app the first generation commits `[1]` while the second is still pending, so the wait and
the exact-output assertion can both run before `[2]` and the duplicate output appear. There is no
barrier that proves the second generation also settled. On the fixed app only the newest generation
can commit, so the row is green and meaningful; on the pre-P3 app the row is a non-deterministic
falsifier.

**Impact.** A future regression that reintroduced unconditional commitment could false-pass the
parallel control occasionally, and the required "each row must be non-vacuous" evidence is not
deterministic. It does not change the candidate result (28/28) or the app verdict.

**Recommendation (test-only).** Add a deterministic completion barrier before the S4-01 assertion:
e.g. have the slow cell increment a `nbVars` finish counter and run a separate follow-up cell that
waits for the count to reach 2 (then assert the original cell's `[1]`/exact output and the follow-up
cell's next count), or poll an equivalent sandbox-visible marker. Do not weaken the `[1]`/one-`Out:`
assertions. Re-run the control (expected 28/28) and record the targeted repeat.

### QA-P3A-02 - Two record figures are wrong: the negative control is not 28/28, and the baseline line count is inconsistent - **Low** (documentation)

**Evidence (a).** Record SS1.6.1 and the cycle log state the control was 28/28 failed, with the
same per-row classification, and that a re-run after the fixture change was identical. QA observed
27/28; the single difference is S4-01 Chromium `file://` (SS7). The other 27 symptoms match the
record's table exactly. A 6/6 targeted repeat supports the row's intended failure, but the record's
exact figure is not what QA measured.

**Evidence (b).** Record SS1.4 prints the pre-P3 baseline as 192,430 bytes / 4,872 CRLF pairs /
**4,547 lines**. The first two figures are correct (independently reconstructed, SHA `A5CE0B98...`),
but 4,872 CRLF pairs and the byte-exact file give **4,873 lines**; the P3-A diff is 186 insertions
minus 34 deletions = +152 net lines, and 5,025 - 152 = 4,873. 4,547 is arithmetically inconsistent
with the record's own baseline row and with the verified candidate. The candidate's 5,025 is
correct.

**Recommendation.** Amend the record/cycle-log entry to state the observed 27/28 and the S4-01
sampling race (or land the QA-P3A-01 barrier and record the resulting 28/28), and correct the
baseline line count to 4,873. These are evidence/number accuracy corrections, not app defects.

### QA-P3A-03 - Stability is conditionally reproducible (Firefox boot/CDN flakes on attempt 1) - **Informational** (environment)

**Evidence.** Attempt 1: 124 passed / 16 failed in 3.3 m, all Firefox. 10 failures are
`page.waitForSelector` 60 s boot timeouts at `waitForApp` (QA-P2A-04 class); 6 are final
`mon.expectNone()` failures caused only by Google-Fonts CORS/download console errors
(`fonts.gstatic.com`, Inter/JetBrains Mono) - the QA-P2B-03 noise class. No app prompt/output/
counter assertion failed; the six noise tests passed all functional assertions before the final
error check. Attempt 2: **140/140**, 70/70 per browser, 70/70 per origin, 1.4 m.

**Assessment.** The app/test determinism logic is stable; the flakes are the known Firefox
boot/CDN-environment classes, amplified by 10-worker `--repeat-each=5` load. The required repeat was
performed and the clean run is the stability evidence; attempt 1 is not counted as a pass. If the
project wants unconditional stability, the harness could preflight the CDN/fonts and/or reduce
stability workers; that is a harness improvement, not P3-A. The record's "140/140 clean, no
timeouts" should be qualified as an attempt-level figure.

---

## 9. Residuals and explicit non-coverage

- **P3-B..F are not implemented.** No claim is made for Pyodide serialization / per-run stream
  sinks / inspector snapshot sequence (P3-B), run-all snapshot/policy/stop/`Shift+F5`/JSON-YAML-
  Markdown failure propagation (P3-C), full CodeMirror/iframe/listener teardown and 50-cycle
  retention measurement (P3-D), SQL scope/reset/row cap and JS/Pyodide timeouts (P3-E), or static
  guards/docs package (P3-F).
- Python stdout/stderr still uses one global sink; concurrent Python attribution is not claimed.
- Run-all still iterates the live `nb.cells` array and keeps its existing completion behavior until
  P3-C; the P3-A change makes `runCell` return an outcome, but per-cell Run ignores it and run-all
  is not reworked in this batch.
- No execution timeout/cancellation; a hung run remains pending (P3-E). Python/SQL output remains
  unbounded.
- `renderCells` removes the old CodeMirror wrapper and change handler and clears the instance map,
  but does not null every held field. The handoff's full "null the refs" measurement and the 50-cycle
  retention checks are P3-D; P3-A only needs safe rerenders.
- The handoff-prescribed replay path uses `renderOutputBlocks(..., false)` after a real rerender;
  for an HTML cell this would show the restore placeholder. The path is practically unreachable
  for HTML because HTML execution is synchronous (no await window for an adder click), it is
  spec-prescribed, and it is not exercised by the JS-only S4 rows. P3-D/P3-F should decide/test it.
- WebKit, real Pyodide/matplotlib, real sql.js edge cases, native file pickers, true CDN outage
  behavior and pixel-level UI polish remain outside the committed Chromium + Firefox matrix, as in
  Phase 2.
- The spec reuses the pre-existing `switchToTab` helper's 120 ms editor-rebuild wait; it is not the
  determinism device for the P3-A rows (the release gate is), and no new fixed test sleep was added.
- Findings QA-P3A-01..03 remain open on the test/evidence side; none blocks the P3-A app behavior.

---

## 10. Repository state after this review

- HEAD `bdf1d13`; `origin/wp/phase1` `9b1e28c`; branch `wp/phase1`; no push, merge, reset, clean,
  stash or branch switch.
- Tracked tree clean (`git status --porcelain` empty); `git diff --check` exit 0.
- App unchanged after all runs: blob `2c130ab9264c6435bb6a6bbec12960d636d62e7e`, SHA-256
  `EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285`, 199,845 bytes, 5,024 CRLF
  pairs, 5,025 lines.
- Negative-control temp file unchanged: `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63`.
- No app, test, handoff, record, cycle-log, prior-report or rollback-fixture file was modified.
  The only addition is this report (`docs/audit/Notebook_Studio_Phase3_QAQC.md`), which is untracked
  and not committed. `test-results/` is gitignored.
- `NB_APP_PATH` is unset in the final shell.

---

## 11. Verdict and Gate G3 statement

**P3-A QA verdict: PASS WITH FINDINGS.**

The P3-A implementation meets the N06 design and the candidate evidence is green on all required
matrices. QA-P3A-01 is a real test-evidence weakness (the negative control can false-pass S4-01
under parallel load) and QA-P3A-02/03 are evidence-accuracy/conditionally-reproducible-stability
notes; none is a blocking application defect. The one control pass is reported as a finding, not
softened or counted as a pass.

**Gate G3 is not declared by this report.** The independent auditor owns the P3-A decision and the
G3 evidence assessment. P3-B..F remain unimplemented and unclaimed.

---

## 12. Addendum - remediation re-verification (`a4ea19e`, December 3, 2026)

**Amended P3-A QA verdict: PASS.** The coder's remediation commit `a4ea19e` is test/documentation
only; the app is byte-identical to `bdf1d13`. The S4-01 completion barrier closes QA-P3A-01, the
record corrections close QA-P3A-02, and the stability record now matches the independently observed
attempt-level behavior (QA-P3A-03, informational, noted). Sections 1-11 above are the historical
review of `bdf1d13` and are retained unchanged; this section supersedes only the verdict and finding
status.

### 12.1 Remediation scope (independently verified)

`git diff bdf1d13..a4ea19e --numstat`:

| File | Insertions | Deletions |
| --- | ---: | ---: |
| `docs/remediation/Notebook_Studio_Cycle_Log.md` | 3 | 0 |
| `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` | 47 | 12 |
| `tests/phase3-determinism.spec.js` | 23 | 2 |
| `scripts/notebook-studio.html` | **0** | **0** |

`git diff bdf1d13..a4ea19e -- scripts/notebook-studio.html` is empty. The app blob is still
`2c130ab9264c6435bb6a6bbec12960d636d62e7e`, SHA-256
`EFF125B6D19DC549AD9C168473E3233A0C7A3EE21D8855EB41859C930799F285`, 199,845 bytes, 5,024 CRLF
pairs, 5,025 lines. No handoff, plan, prior report or rollback-fixture file changed. The only test
change is the S4-01 barrier described below; the other six rows are byte-identical.

### 12.2 The S4-01 barrier (source-reviewed, not taken from the record)

- `SLOW` now increments `nbVars.__p3aRuns` after its 4 s timer (line 29).
- `TWO_RUNS_BARRIER` (lines 70-75) waits in 20 ms yields until `__p3aRuns >= 2`, then returns
  `'BARRIER'`.
- S4-01 seeds cell `r2` with that barrier (lines 158-161); after the forced second Run click it runs
  the barrier cell and waits for it (line 175), then asserts the original cell's `[1]` and exact
  `['SLOW','Out: SLOW-RESULT']` (lines 177-178), and additionally the barrier cell's `[2]` and
  `['Out: BARRIER']` (lines 179-180). The original cell0 assertions are unchanged.
- Ordering is deterministic: the barrier only returns after both sandbox executions have finished,
  and the runner's result messages are FIFO on the same port, so both run completions (and any
  count bump) are posted before the barrier result. On the pre-P3 app the first commit `[1]` and the
  second `[2]` are both processed before the assertion; on the fixed app only the newest commits
  `[1]`, then the barrier `[2]`.
- The barrier also closes the residual "dropped forced click" vacuity: a dropped second click
  leaves `__p3aRuns < 2` and a failed barrier run never leaves `[ ]`, so the test fails by timeout
  instead of passing with one run. No `.skip`/`.only`/retry/conditional pass was introduced.

### 12.3 Closure evidence (fresh runs)

| Check | Result |
| --- | --- |
| Fixed app, P3-A matrix | **28/28 passed** (22.6 s): Chromium 14, Firefox 14; file 14, HTTP 14 |
| Fixed app, targeted `--grep "S4-01"` | **4/4 passed** (8.8 s): Chromium 2, Firefox 2; file 2, HTTP 2 |
| Negative control, whole spec, pre-P3 blob | **28/28 failed**: Chromium 14, Firefox 14; file 14, HTTP 14; no pass |
| Negative control, S4-01 | **4/4 failed** at `Expected "[1]" / Received "[2]"` (line 177): CF, CH, FF, FH |
| Negative control, `--grep "S4-01" --repeat-each=4` | **16/16 failed**, every one `Expected "[1]" / Received "[2]"` |
| Temp control blob | `df4aeb870b9f6d2ca022d9f9ae83cf7a48280d63` before and after; read-only, 187,558 UTF-8 LF bytes |
| Post-remediation stability, `--repeat-each=5` | **140/140 passed** (1.4 m): Chromium 70, Firefox 70; file 70, HTTP 70 |
| `npx playwright test --list` | **410 tests in 7 files** |
| `node tests/check-inline-syntax.mjs` / spec parse / `git diff --check` | OK (inline script 156,663 chars; exit 0; diff clean) |

The whole control therefore now fails all 28 runs, and S4-01 fails 4/4 in the parallel control and
16/16 in the targeted repeat; the previous 27/28 false pass is not reproducible with the barrier.
The fixed app remains green. The negative-control file hash was unchanged before and after; the
control run did not modify it.

### 12.4 Finding-by-finding status

- **QA-P3A-01 (Medium, test-side) - CLOSED.** The barrier is present, orders both completions
  before the assertion, and changes no original assertion. Independent evidence: fixed 28/28 and
  S4-01 4/4; control 28/28 failed with S4-01 4/4 `[1]` expected / `[2]` observed; targeted control
  repeat 16/16 failed. No false pass remains, and a dropped click now fails rather than passes.
- **QA-P3A-02 (Low, documentation) - CLOSED.** The record now states the baseline as 4,873 lines
  with 187,558 UTF-8 LF bytes, and distinguishes the 187,558 LF form from the 192,430-byte
  4,872-CRLF-pair working-tree form with SHA-256 `A5CE0B98...`. Independent measurements match all
  of these numbers, and the candidate identity is unchanged. Record SS1.6.1 now records both the
  pre-remediation 27/28 observation and the post-fix 28/28; the cycle log and SS1.9 agree.
- **QA-P3A-03 (Informational, environment) - NOTED.** The record now presents stability as
  attempt-level: attempt 1 was 124/140 with the documented Firefox boot-timeout/font-CDN classes and
  zero assertion/counter failures; the post-remediation run was 140/140. QA reproduced 140/140 on
  the post-remediation spec. This remains an environment note, not an app defect.

### 12.5 Record corrections checked against QA measurements

| Figure | Record | QA measurement |
| --- | --- | --- |
| Baseline LF form | 187,558 UTF-8 bytes, 4,872 LFs, no trailing newline | 187,558 bytes, 4,872 LFs, 4,873 `Get-Content` lines |
| Baseline CRLF form | 192,430 bytes, 4,872 pairs, SHA `A5CE0B98...` | re-expanded in memory: 192,430 / 4,872 / `A5CE0B98AB56A94A2B7F3218B91CB3EBFCC42D1F9EB7627BA2DB47F9FB772225` |
| Candidate | blob `2c130ab9...`, SHA `EFF125...`, 199,845 / 5,024 / 5,025 | exact match after all runs |
| Negative control | pre 27/28, post 28/28 | pre-review 27/28; post-remediation 28/28 |
| Stability | attempt-level, post-remediation 140/140 | 140/140, 70/70 per browser/origin |

### 12.6 Residuals after remediation

- P3-B..F remain unimplemented and unclaimed; Gate G3 remains undeclared.
- The full 410-test matrix was not re-run for this closure pass, per the stated closure scope. The
  app is byte-identical to `bdf1d13`, where QA already measured 410/410; the only changed spec row
  is S4-01, now 28/28 + 140/140 stability + control 28/28.
- Firefox boot-budget and font-CDN environment flakes can still occur under high parallel load;
  the post-remediation stability run was clean on this attempt, and the record now discloses the
  attempt-level history.
- No new application defect was found in the remediation; no assertion was weakened.

### 12.7 Repository state after this addendum

- Reviewed HEAD: `a4ea19e` (remediation) on `bdf1d13` (P3-A) and `b3a6d79` (handoff); origin
  `wp/phase1` remains `9b1e28c`.
- App after all runs: blob `2c130ab...`, SHA `EFF125...`, 199,845 bytes, 5,024 CRLF pairs, 5,025
  lines. Temp control blob `df4aeb...`. `git diff --check` clean; `NB_APP_PATH` unset.
- QA committed only this report; no app, test, handoff, record, cycle-log, prior-report or
  rollback-fixture file was modified; no push, merge, reset, clean, stash or branch switch.
