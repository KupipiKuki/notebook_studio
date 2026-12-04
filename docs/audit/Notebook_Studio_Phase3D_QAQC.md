# Notebook Studio — Phase 3 P3-D independent QA/QC report (teardown and 50-cycle retention)

Reviewer: independent QA/QC (spawned reviewer; not the P3-D coder and not the Phase 3 auditor).
Date: 2026-12-03. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`51065de9a917e1269b134af1d618e743f799c87e` ("Phase 3 P3-D: teardown and 50-cycle retention"),
working tree clean. The reviewed chain is `9b1e28c` (`origin/wp/phase1`, Phase 2 complete, Gate
G2) -> `97d8753` (P3-C implementation) -> `e5c1b2a` (P3-C remediation) -> `188075b` (P3-C auditor
APPROVE) -> `9d6b6ec` (P3-D addendum) -> `51065de` (P3-D implementation).

Governing documents (read, not modified): `notebook_studio_remediation_plan.md` section 6 and Gate
G3; `docs/remediation/Notebook_Studio_Phase3_Handoff.md` section 15 (P3-D addendum, including the
`toTextArea` implementation note); `docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md`
section 4; prior QA format and decisions in `docs/audit/Notebook_Studio_Phase3C_QAQC.md` and
`docs/audit/Notebook_Studio_Phase3C_Auditor_Decision.md`.

---

## 1. Verdict

**P3-D QA/QC verdict: PASS WITH FINDINGS.**

> **Post-remediation update (2026-12-03):** the addendum at the end of this report re-reviews
> `a224076`; the amended verdict is **PASS** (QA-P3D-01..05 closed; QA-P3D-06 is informational
> wording only). The text below is retained as the original `51065de` review history.

The application implements the P3-D design: `disposeCellInstance` is the single disposal path and
nulls every instance reference; `renderCells` disposes before clearing and rebuilding; `disposeOutput`
blanks preview `srcdoc` documents and clears the output host on run start, per-cell Clear Output,
Clear All and instance disposal; and Markdown editor visibility is transient
(`isEditingMd`, false after a successful render, true on double-click, honoured by `renderCells`,
reset by a re-run). The 50-cycle rows are real UI operations and the harness counters are
test-only instrumentation. The app diff is confined to disposal/preview/Markdown: no storage key,
schema, export, Studio Bus, P3-B queue, P3-C run-all policy, P3-A generation guard, persisted field,
app test hook or successful-output formatter changed.

Independently measured evidence (all first attempts on this machine, background shell, no concurrent
browser suite, `--workers=4`): P3-D **24/24**; negative control **12 failed / 12 passed** exactly as
documented (S4-20/24/25 fail on all four combinations; S4-21/22/23 pass as pre-green locks); P3-A
**28/28**, P3-B **24/24**, P3-C **28/28**, P2-B **66/66**, P2-A **82/82**; full matrix **486/486**;
stability P3-D `--repeat-each=5` **120/120**; rollback **2/2**; `--list` **486 tests in 10 files**;
inline script **163,617 chars**; spec/helpers parse OK; `git diff --check` clean. No timeout, retry,
skip or socket/CDN console failure affected a candidate result; assertion completeness is addressed
in QA-P3D-02.

The P3-D behavior is accepted. Five findings remain; three Low and two Informational, all
evidence/test-completeness or documentation-accuracy issues, not application defects:

- **QA-P3D-01 (Low, evidence accuracy):** the "`toTextArea` was called" evidence is created by the
  test harness. The app builds editors on a `div`, and CodeMirror 5.65.16 exposes `toTextArea` only
  on `fromTextArea` instances; in the shipped app `typeof editor.toTextArea === 'undefined'`, so the
  guarded call is skipped. The harness adds `CodeMirror.prototype.toTextArea`, counts the attempt,
  and the wrapper then throws (caught). The addendum's "early-returns with no original textarea"
  rationale is factually wrong for this CodeMirror version; the effective teardown is wrapper
  removal plus reference nulling, which no row observes directly.
- **QA-P3D-02 (Low, test completeness):** S4-24 does not implement the binding row's "typing records
  exactly one change (no stale handler)" assertion. It only checks the remaining cell's value.
  Removing `editor.off('change', ...)` (mutant E) leaves all 24 rows green.
- **QA-P3D-03 (Low, evidence interpretation):** the 50-cycle rows do not demonstrate reduced object
  retention versus the P3-C app. P3-A already detached the change handler, removed the wrapper and
  cleared the instance map; the negative control passes S4-21/22/23 and fails S4-20 only because the
  new `disposed` call counter is zero. Wrapper removal and reference nulling are not observed by any
  row (mutants F/G survive). The handoff's S4-20 row ("the pre-P3-D app grows this by 150 because
  its disposal path never runs") is inaccurate; the record does concede no heap/GC proof.
- **QA-P3D-04 (Informational, test hygiene):** S4-23 calls the pre-existing `h.switchToTab`, which
  contains a fixed `waitForTimeout(120)`. The P3-D spec itself has no fixed sleeps; the helper sleep
  is a render settle and no assertion depends on elapsed time.
- **QA-P3D-05 (Informational, consistency/measurement):** the stale-completion clear at app line
  3246 still uses `innerHTML = ''` instead of `disposeOutput`; no preview frame can currently be
  present on that path (run start already disposed, and HTML frames are built only at commit), so no
  leak was observed. Listener instrumentation counts only `window`/`document`/`body`; CodeMirror's
  per-element listeners are not individually removed but die with the detached wrapper, so the
  measured bound is global-only.

**Gate G3 is not declared by this report (or by the coder).** P3-D contributes the 50-cycle
retention/teardown evidence; P3-E (SQL scope/timeouts and Python/JS timeouts) and P3-F (static
guards/docs) remain unimplemented and unverified, so G3 stays open.

---

## 2. Scope and method

Independently reviewed, not taken from the record:

1. Plan section 6 and Gate G3, handoff section 15 in full, record section 4, and the prior P3-C QA
   and auditor decision.
2. The complete application delta `1ac6fd30…` (pre-P3-D blob) -> `HEAD:scripts/notebook-studio.html`
   hunk by hunk (blob-to-blob; +58/-17, seven hunks), plus targeted reading of `renderCells`,
   `disposeCellInstance`, `disposeOutput`, run start/commit/clear paths, `executeMarkdown`, the
   Markdown renderer, the runner-frame creation and the BroadcastChannel construction.
3. `tests/phase3-d-retention.spec.js` and the P3-D additions to `tests/helpers.js` line by line:
   row coverage, exact assertions, `.skip`/`.only`/`fixme`, fixed sleeps, counter installation, and
   the `NB_APP_PATH` control path.
4. Every required command in fresh Playwright contexts on this machine, sequentially in one
   background shell (no other browser suite concurrently), at `--workers=4`: P3-D matrix; negative
   control; P3-A, P3-B, P3-C, P2-B and P2-A regressions; full matrix; stability; rollback;
   `--list`; inline syntax; spec/helper parse; `git diff --check`.
5. Independent mutants on `%TEMP%` app copies through `NB_APP_PATH` (repository blob never changed):
   (A) remove the `toTextArea` call; (B) remove the `renderCells` Markdown hide; (C) make
   `disposeOutput` a no-op; (D) remove the `renderCells` disposal loop but keep the map clear;
   (E) remove `off('change')`; (F) remove the explicit wrapper removal; (G) remove the reference
   nulling. Each copy differed from the candidate by exactly one hunk
   (`git diff --no-index --numstat` = 1 hunk).
6. Read-only browser probes against the candidate: the full Markdown run/rerender/double-click/edit/
   rerun flow (Chromium, `file://`), and the actual `CodeMirror.prototype`/editor `toTextArea`
   surface (Chromium and Firefox, `file://`).
7. Identity and repository state re-derived before and after the runs. No app, test, handoff,
   record, cycle-log, prior report or fixture was modified. The only repository addition is this
   report. Probes and mutant copies live only under `%TEMP%`; `test-results/` is gitignored.

The diff command uses the blob directly (`git diff 1ac6fd30 'HEAD:scripts/notebook-studio.html'`)
because `1ac6fd30` is the pre-P3-D file blob, not a commit.

---

## 3. Application identity (independently re-derived)

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| **P3-D candidate (HEAD `51065de`, working tree)** | **`fb6a3610690c3a1a384378d1e52066f524542676`** | **`2D1D95DEEF3F81286B0F979178AAA4BEE6F04C49663C3172A60B6D307D437637`** | **206,797** | **5,193** | **5,194** |
| Pre-P3-D (P3-C approved), CRLF reconstruction from blob | `1ac6fd30a37f003dc9231433c1147ec84534436d` | `5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8` | 205,218 | 5,152 | 5,153 |

The Git blobs are LF-normalised (`fb6a…` is 201,604 bytes; `1ac6fd30…` is 200,066 bytes). The
negative-control file `%TEMP%\opencode\notebook-studio-pre-p3d.html` is the blob-exact LF copy:
`git hash-object --no-filters` = `1ac6fd30a37f003dc9231433c1147ec84534436d`, 200,066 bytes, 0 CRLF
pairs, SHA-256 `8BDE086BE843DD27086E9656C9FF234E15BB1DFBF5F3E516C6D4DD11A73CB8DA`. The temp copy
hashed to `1ac6fd30…` before and after the control run; the candidate working-tree blob hashed to
`fb6a…` before and after all runs. `git diff 1ac6fd30 HEAD:scripts/notebook-studio.html` is exactly
+58/-17 in seven hunks.

---

## 4. Diff scope and contract review

The seven hunks are confined to disposal/preview/Markdown:

| Old line | Area | Change |
| ---: | --- | --- |
| 1880 | Markdown rendered view | `ondblclick` also sets `inst.cellData.isEditingMd = true`. |
| 2794 | Cell rendering / disposal | Adds `disposeCellInstance` (off change handler, best-effort `toTextArea`, wrapper removal, `disposeOutput`, six refs nulled) and `disposeOutput` (blank every `iframe.srcdoc`, then permitted `innerHTML` clear); `renderCells` calls it for every instance before `cellInstances.clear()` and the host clear. |
| 2928 | Markdown restore | Hides `.cell-editor-wrap` after restoring a Markdown `outputModel` when `isEditingMd !== true`. |
| 2975 | Per-cell Clear Output | `innerHTML = ''` replaced by `disposeOutput(outputBox)`. |
| 3129 | Run start | `inst.outputEl.innerHTML = ''` replaced by `disposeOutput(inst.outputEl)`. |
| 3905 | `executeMarkdown` success | Sets `isEditingMd = false` before hiding the editor. |
| 4019 | Clear All | `inst.outputEl.innerHTML = ''` replaced by `disposeOutput(inst.outputEl)`. |

No hunk touches storage, `schemaVersion`, save/load/import/export shapes, the Studio Bus, the P3-B
Pyodide queue, P3-C run-all policy/summaries, the P3-A generation/ownership guard, the single JS
runner frame (`data-nb-js-runner`) or the BroadcastChannel construction. No new persisted field
(the Markdown flag already existed and `toPersistedCell` remains an allowlist); no `__test`,
`__retention`, `__cmCount` or `NB_APP_PATH` reference exists in the app. Successful output formatting
is untouched (no formatter/renderer hunks), and P3-A/P3-B/P3-C/P2-A/P2-B regressions are green.

---

## 5. Semantics (adversarial source review)

### 5.1 Cell disposal

`disposeCellInstance` is the only teardown path (`off('change')`, `getWrapperElement` and
`cellInstances.clear()` each occur only there/`renderCells`). For every instance `renderCells`
calls it, then clears the map, then clears the host container. It nulls exactly the six references
stored on an instance (`editor`, `card`, `outputEl`, `headerEl`, `cellData`, `changeHandler`). An
in-flight run keeps its own `cellData`/generation references, so disposal cannot bypass the P3-A
guard; the guard stale path is unchanged.

### 5.2 Preview disposal

`disposeOutput` blanks every preview `iframe.srcdoc` in a `try/catch` and then clears the host.
It is called from instance disposal, per-cell Clear Output, run start and Clear All. The HTML/CSS
preview frames are built only by the shared renderer at commit, not by the executors, so run start
has already disposed any previous frame before a commit can add a new one. The one clear path not
routed through the helper is the stale-completion branch (finding QA-P3D-05); no frame can be
present there under the current executor/render split.

### 5.3 Markdown visibility

`executeMarkdown` sets `cell.isEditingMd = false` and hides the editor only after a successful
render with non-empty source. The rendered view's double-click sets the flag true and shows the
editor. `renderCells` restores the Markdown output and hides the editor only when `outputModel`
exists and the flag is not true; a re-run resets it. The flag is transient and excluded from
`toPersistedCell`; the P2-A QA-S2-03 test still passes.

### 5.4 Process-lifetime invariants

The runner frame is created once (`data-nb-js-runner`) and the Studio Bus `BroadcastChannel` once;
no P3-D path recreates either. S4-23 measures one of each after 50 cycles/tab switches, and the
negative control confirms this invariant was already true before P3-D.

### 5.5 Successful formatting and persistence

No output-rendering/formatting code changed. `toPersistedCell`, save/load/export, autosave and the
error-log shape are outside the diff; P2-A (which includes the `isEditingMd`/`outputModel` persistence
guard) is green.

---

## 6. Test-quality inspection

- Six rows (`S4-20…S4-25`) run in two browser projects and two origins (fresh contexts, synthetic
  storage, `trackErrors(...).expectNone()`), **24 tests**.
- No `.skip`, `.only`, `fixme`, retry, or fixed sleep in `phase3-d-retention.spec.js`. The only
  fixed sleep reachable from the spec is the pre-existing `h.switchToTab` 120 ms settle
  (QA-P3D-04); no assertion depends on wall-clock time.
- The cycles are real UI operations: between-cell adder clicks + delete action buttons (50 each in
  S4-20/S4-22, 25 add/delete pairs plus 50 tab clicks in S4-23), real Run and Clear Output buttons
  (50 run/clear pairs in S4-21), and real double-click/edit (S4-24/S4-25). No synthetic counter
  increments substitute for an operation.
- The counters are harness instrumentation: `installRetentionCounters` is an init script wrapping
  `EventTarget.addEventListener/removeEventListener` and `BroadcastChannel`; `installCodeMirrorCounters`
  is a post-boot wrapper of the `window.CodeMirror` constructor and `toTextArea`. The app contains no
  reference to these globals. (The `toTextArea` wrapper's accuracy is QA-P3D-01.)
- S4-20 has a non-vacuity guard (`created > 0`), S4-25 asserts exact `display` values, S4-21 asserts
  exact frame counts (1 while rendered, 0 after clear, 0 at the end), and S4-23 asserts exactly one
  frame/channel. S4-24 is narrower than the binding row (QA-P3D-02).

---

## 7. Evidence runs (exact counts)

All commands ran in a background shell, sequentially, with no other browser suite concurrent. Every
candidate run below was first-attempt and clean (no retries, timeouts, or CDN/socket noise).

| Check | Result |
| --- | --- |
| P3-D matrix | **24/24 passed** (57.8 s): 12 Chromium, 12 Firefox; 12 `file://`, 12 loopback HTTP (6 per combination). Longest row 17.4 s (S4-21 Firefox `file`), well under the spec's local 180 s budget. |
| Negative control, byte-exact P3-C app | **12 failed / 12 passed** (1.0 m): 3 fail/3 pass per combination; rows below. |
| P3-A regression (`phase3-determinism.spec.js`) | **28/28 passed** (26.2 s) |
| P3-B regression (`phase3-b-pyodide-queue.spec.js`) | **24/24 passed** (29.9 s) |
| P3-C regression (`phase3-c-run-all.spec.js`) | **28/28 passed** (23.6 s) |
| P2-B regression (`phase2b-js-isolation.spec.js`) | **66/66 passed** (39.9 s) |
| P2-A regression (`phase2-security` + `phase2-qa-strengthening`) | **82/82 passed** (54 + 28; 21.3 s + 15.4 s) |
| Full committed matrix | **486/486 passed** (5.4 m): 243 Chromium, 243 Firefox; 240 `file`, 240 HTTP, 6 origin-neutral. |
| Stability, P3-D `--repeat-each=5` | **120/120 passed** (4.1 m): 60 per browser, 60 per origin, 30 per combination. |
| Rollback compatibility | **2/2 passed** (4.5 s) |
| `npx playwright test --list` | **486 tests in 10 files** |
| Inline syntax (`node tests/check-inline-syntax.mjs`) | OK (163,617 chars) |
| Spec/helpers parse (`node --check`) | OK |
| `git diff --check` | exit 0 |

---

## 8. Negative control (required, byte-exact pre-P3-D app)

| Row | Chromium `file` | Chromium `http` | Firefox `file` | Firefox `http` | Observed failure on the P3-C app |
| --- | --- | --- | --- | --- | --- |
| S4-20 | fail | fail | fail | fail | `created - disposed` = **150** vs expected 0 (no `toTextArea` call counter). |
| S4-21 | pass | pass | pass | pass | Pre-green lock; `innerHTML = ''` already kept the frame count bounded. |
| S4-22 | pass | pass | pass | pass | Pre-green lock; global listener net was already bounded. |
| S4-23 | pass | pass | pass | pass | Pre-green lock; runner frame/BroadcastChannel were already process-lifetime. |
| S4-24 | fail | fail | fail | fail | `cm.disposed` = **0** vs expected ≥ 2. |
| S4-25 | fail | fail | fail | fail | `.cell-editor-wrap` display `block` vs expected `none` after rerender. |

This matches the addendum's expected control exactly: S4-20/24/25 are the P3-D discriminators (and
S4-21/22/23 are documented locks, not new behavior).

---

## 9. Independent mutants (`%TEMP%` copies, `NB_APP_PATH`)

Each mutant changed exactly one hunk of the candidate; the repository app and negative-control blob
were unchanged afterwards (`fb6a…` and `1ac6fd30…` re-hashed).

| Mutant | Change | Result | Rows that caught it |
| --- | --- | --- | --- |
| A | Remove the `disposeCellInstance` `toTextArea` call | **8 failed / 16 passed** | S4-20 and S4-24 on all four combinations |
| B | Remove the `renderCells` Markdown hide | **4 failed / 20 passed** | S4-25 on all four combinations |
| C | Make `disposeOutput` a no-op (no blanking/clearing) | **4 failed / 20 passed** | S4-21 on all four combinations |
| D | Remove the `renderCells` disposal loop (keep `cellInstances.clear()`) | **8 failed / 16 passed** | S4-20 and S4-24 on all four combinations |
| E | Remove `editor.off('change', …)` | **24/24 passed** | none — **survivor** |
| F | Remove the explicit wrapper removal | **24/24 passed** | none — **survivor** |
| G | Remove the six reference nullings | **24/24 passed** | none — **survivor** |

The required mutants A–D are caught by the intended rows. Survivors E–G show that the individual
effective-teardown lines (handler detach, wrapper removal, reference nulling) are not independently
observed; S4-20/24 only observe the disposal loop and the harness's `toTextArea` call counter. This
is the evidence behind QA-P3D-01/02/03.

---

## 10. User-visible behavior probe

A read-only probe (Chromium, `file://`, seeded Markdown notebook) confirmed the visible flow:

| Step | Editor wrap | Rendered views | Text | Prompt |
| --- | --- | --- | --- | --- |
| After Run | `none` | 1 ("Hi") | `# Hi` | `[1]` |
| After adding a JS cell (rerender) | `none` | 1 | `# Hi` | `[1]` |
| After double-clicking the rendered view | `block` | 1 | `# Hi` | `[1]` |
| After editing to `# Edited` + another rerender | `block` | 1 | `# Edited` | `[1]` |
| After re-running | `none` | 1 ("Edited") | `# Edited` | `[2]` |

No page errors or console errors were recorded. The keyboard edit through CodeMirror worked and the
preview updated on the re-run, so Markdown editing and input are not regressed. The P3-C run-all and
P3-B queue suites are green, and the HTML preview rows still render exactly one frame.

A separate probe on the live candidate (Chromium and Firefox) measured
`typeof CodeMirror.prototype.toTextArea` and `typeof editor.toTextArea` as **`undefined`** in both
browsers; after the harness-style prototype patch, the call throws
`TypeError: Cannot read properties of undefined (reading 'apply')` (Chromium) /
`TypeError: can't access property "apply", original is undefined` (Firefox), which
`disposeCellInstance` catches. This is QA-P3D-01.

---

## 11. Findings

### QA-P3D-01 (Low — evidence accuracy): the `toTextArea` evidence is harness-created; the addendum rationale is wrong

**Evidence.** The app creates editors as `CodeMirror(editorWrap, { … })` (line 2915), not
`fromTextArea`. CodeMirror 5.65.16 defines `toTextArea` only per instance inside `fromTextArea`'s
`finishInit`; there is no prototype method. The live probe confirms
`typeof CodeMirror.prototype.toTextArea === 'undefined'` and `typeof editor.toTextArea === 'undefined'`
in Chromium and Firefox. Consequently the guarded call at line 2809 is skipped in the shipped app.
`installCodeMirrorCounters` (helpers.js lines 673–690) assigns `proto.toTextArea` after boot with
`const to = proto.toTextArea` (undefined), increments `__cmCount.disposed`, and then throws when it
calls `to.apply(...)`. `disposeCellInstance` swallows that TypeError. Thus S4-20's `created - disposed`
and S4-24's `disposed >= 2` measure call attempts that fail, not a successful CodeMirror teardown.
Mutant A (remove the call) is behaviorally identical to the shipped app in an uninstrumented page,
yet it turns 8 rows red; those rows therefore observe the harness-added method, not shipped behavior.

The addendum (section 15.2 A.2) says `toTextArea` "is a no-op (it early-returns with no original
textarea)" and that "its invocation is what S4-20/S4-24 count"; record 4.2 repeats the no-op claim.
The early-return premise is false for this CodeMirror version. The effective teardown is the handler
detach, wrapper removal and reference nulling; wrapper removal is redundant with the host clear, and
the map clear already drops the references (see QA-P3D-03).

**Impact.** No functional defect: the guarded call is harmless and the disposal path removes the
wrapper and clears the map. But the evidence does not prove a real CodeMirror teardown API ran, and
the binding/record wording overclaims. Recommend correcting the addendum/record and treating the
S4-20/24 `disposed` value as a call-attempt counter, or using an observable post-disposal check
instead of the synthetic method.

### QA-P3D-02 (Low — test completeness): S4-24 omits the binding "no stale handler" assertion

**Evidence.** Handoff section 15.3 S4-24 requires that typing in the remaining cell "records exactly
one change (no stale handler)". The spec (lines 192–210) only checks `editorDom === 1`,
`cm.disposed >= 2`, the remaining cell's value after real typing, and no page error. It does not
count change events or assert one `recordChange` per keystroke. Mutant E removes
`editor.off('change', …)` and still passes **24/24**, so the detach has no failing row. The `disposed
>= 2` total is also not per-deleted-cell and counts the throwing harness stub (QA-P3D-01).

**Impact.** Low. The deleted wrapper is detached and `cellInstances.clear()` drops the instance, so
a stale handler cannot fire in this scenario; user impact is not demonstrated. The row's stated lock
is nevertheless missing. Recommend adding a change-event count (or an equivalent stale-handler probe)
if S4-24's wording is retained.

### QA-P3D-03 (Low — evidence interpretation): 50-cycle "retention" is call accounting, not a demonstrated reduction

**Evidence.** The removed hunk shows P3-A already detached the change handler, removed the wrapper
and cleared the instance map on every `renderCells`. The negative control passes S4-21/22/23 (frame,
global-listener and process invariants) and fails S4-20 only because the new `disposed` counter is
zero (`created - disposed = 150`). Mutants F (wrapper removal removed) and G (reference nulling
removed) both pass 24/24; no row observes the refs or detached wrappers. The record's limit section
concedes "not by heap snapshots or GC proof", but the addendum's S4-20 row "the pre-P3-D app grows
this by 150 because its disposal path never runs" is inaccurate: P3-A's disposal path ran; it simply
did not call the newly counted (and in production absent) `toTextArea`.

**Impact.** Low for the P3-D decision because G3 is not declared and the live DOM/global-listener/
frame bounds and the teardown call path are still locked. It does mean the 50-cycle retention clause
is supported by live-count/call-accounting evidence, not by a demonstrated reduction in retained
objects versus P3-C. The report should not claim otherwise; a heap/GC or retained-ownership probe
would be required for a stronger claim.

### QA-P3D-04 (Informational — test hygiene): S4-23 uses the pre-existing 120 ms tab-switch settle

**Evidence.** `h.switchToTab` (helpers.js line 253) calls `page.waitForTimeout(120)`; S4-23 invokes it
50 times (25 tab-switch pairs). The addendum says "no fixed test sleeps". The P3-D spec itself
contains none, the sleep is pre-existing, and the assertions are count-based (one runner frame, one
channel); the 5× stability run is green. No correctness impact; noted for consistency.

### QA-P3D-05 (Informational — consistency/measurement): stale clear and per-element listener bound

**Evidence.** The stale-completion branch at app line 3246 clears with `innerHTML = ''`, not
`disposeOutput`; under the current executor/render split no preview frame can be present there
(run start disposed the previous output; HTML/CSS frames are built only at commit), so no leak was
observed. The listener counter only classifies `window`, `document` and `document.body` as global;
CodeMirror's per-element listeners are not individually removed, but they become collectable with the
detached wrapper and are outside the measured global bound. Both are residuals of the measurement,
not regressions.

---

## 12. Residuals and Gate G3 status

- Retention is measured by live DOM/count invariants and disposal-call accounting, not by heap
  snapshots or GC proof; S4-20/24 do not observe wrapper removal or reference nulling (QA-P3D-01/03).
- S4-21/S4-22/S4-23 are pre-green locks on the P3-C app; only S4-20/S4-24 (call path) and S4-25
  (Markdown visibility) discriminate P3-D. This is documented and expected, but it limits how much
  the P3-D matrix proves about retention.
- WebKit, real Pyodide/matplotlib, and real sql.js remain outside the matrix, as recorded.
- The stale-output clear at line 3246 and the global-only listener counter are low-risk residuals
  (QA-P3D-05).
- The toTextArea and "retention grew without P3-D" wording in the handoff/record should be corrected
  or accepted by the auditor (QA-P3D-01/03); this QA report did not modify those binding documents.

**Gate G3:** not declared. P3-D contributes the 50-cycle retention/teardown evidence (S4-20…S4-25).
P3-E (SQL scope/timeouts and Python/JS timeouts) and P3-F (static guards/docs) remain unimplemented
and unverified, so G3 is still open. This QA report neither declares G3 nor closes it.

---

## 13. P3-D QA/QC decision

**P3-D QA verdict: PASS WITH FINDINGS.** The P3-D application change is behaviorally correct and
regression-free in this environment; all required matrices, controls, stability and identity checks
pass, and the negative control classifies exactly as documented. The findings are evidence/documentation accuracy
and test-completeness issues (three Low, two Informational), not blocking application defects. The
auditor should record the toTextArea/retention wording corrections and the unverified
`off('change')` assertion before any G3 closure. The only repository change from this review is this
report.

---

## Addendum (2026-12-03) — QA-P3D-01..05 closure on `a224076`

**Amended P3-D QA verdict: PASS.** The original `51065de` verdict above
(**PASS WITH FINDINGS**) is retained as history. All five original findings are now closed, or
accepted as the explicitly documented limits QA-P3D-03/04/05 required. One new **Informational**
documentation-wording nit (QA-P3D-06) remains; it is non-blocking, does not affect the app or tests,
and is listed for the auditor/record owner.

### A1. Reviewed remediation and identity

- HEAD `a224076ae9513b0bd59e1c6c430b6e8e6f685ecd` ("Phase 3 P3-D QA remediation: real retention
  evidence, no toTextArea counter (QA-P3D-01..05)") on top of `62f6adc` (this report), `51065de`
  (P3-D) and `9d6b6ec`; working tree clean.
- Final app: blob **`408e111399ee7709903c1a80013f4a22540bfe49`**, SHA-256
  **`9531B48F168D6F9DA3B8D3F9D6716919FAAE5C98701FFABC4709217D9B244F99`**, **206,703** bytes,
  **5,192** CRLF pairs, **5,193** lines.
- `git diff 51065de..a224076 -- scripts/notebook-studio.html` is exactly **one deleted line**: the
  guarded `editor.toTextArea()` call. No other app change. The pre-remediation build reviewed above
  was `fb6a3610…`; the pre-P3-D negative-control blob remains `1ac6fd30…` (re-hashed before/after;
  temp copy unchanged).
- `git diff 1ac6fd30 'HEAD:scripts/notebook-studio.html'` is now **+57/−17** in the same seven
  hunks; the only delta from the reviewed `fb6a…` build is the removed dead call.
- The app contains no `toTextArea`, `__cmTrack`, `__retention`, `__cmCount`, `__test` or
  `NB_APP_PATH` reference.

### A2. Harness and row changes (independently read)

- `tests/helpers.js::installCodeMirrorCounters` is now a pre-boot init script with a lazy
  `window.CodeMirror` property hook. It wraps the constructor on the first read, tracks every
  editor (including the boot render), and wraps `on`/`off` to maintain each editor's `change`
  handler list.
- `retentionSnapshot` reports `{ tracked, connected, staleHandlers }`: a tracked editor counts as
  connected only when `getWrapperElement().isConnected`; `staleHandlers` is the number of change
  handlers still present on tracked editors whose wrapper is disconnected.
- S4-20 asserts `tracked > 0`, `connected === 1`, `staleHandlers === 0`; S4-22 additionally asserts
  `connected === cellCount` and `staleHandlers === 0`; S4-24 asserts `tracked >= 2`, `connected === 1`
  and `staleHandlers === 0` after deleting a cell. The counters are still harness instrumentation;
  the app has no hooks. No `.skip`/`.only`/`fixme`, no fixed sleep in the spec, and the 50 cycles are
  real UI operations.

### A3. Boot-tracking and handler-detach probe

An independent read-only probe imported the real helpers, installed the CodeMirror hook **before**
`page.goto`, and seeded one JS cell (Chromium, `file://`):

| State | Cells | tracked | connected | staleHandlers | Live editor handlers |
| --- | ---: | ---: | ---: | ---: | ---: |
| Immediately after boot | 1 | 1 | 1 | 0 | 1 |
| After adding a JS cell (rerender) | 2 | 3 | 2 | 0 | 1 per live editor |
| After deleting the added cell | 1 | 4 | 1 | 0 | 1 |

The boot editor is tracked (tracked = 1 before any user action), the pre-rerender editors are
disconnected with zero handlers, and only the live editor remains connected. No page or console
errors. This confirms the init hook observes the boot render and that S4-24's handler-detach
assertion is meaningful, not a call counter.

### A4. Evidence runs (exact counts)

All runs were sequential in a background shell, no concurrent browser suite, `--workers=4`, first
attempt, no retries/timeouts/CDN noise.

| Check | Result |
| --- | --- |
| P3-D matrix | **24/24 passed** (57.8 s): 12 Chromium, 12 Firefox; 12 `file`, 12 HTTP; 6 per combination |
| Negative control, byte-exact P3-C app | **4 failed / 20 passed** (58.1 s): **S4-25 only** on every combination; S4-20/21/22/23/24 pass as pre-green bounds/locks |
| Full matrix | **486/486 passed** (5.4 m): 243 Chromium, 243 Firefox; 240 `file`, 240 HTTP, 6 origin-neutral |
| Stability P3-D `--repeat-each=5` | **120/120 passed** (4.1 m): 60 per browser, 60 per origin, 30 per combination |
| Rollback / `--list` | **2/2 passed** (4.7 s) / **486 tests in 10 files** |
| Inline syntax / parse / `git diff --check` | **163,523 chars** OK / OK / exit 0 |
| Markdown probe (final app) | hidden after run and rerender; shown on dblclick; stays shown and keeps `# Edited` through a rerender; hidden again with preview `Edited` after rerun; no errors |
| `typeof CodeMirror.prototype.toTextArea` / editor | **`undefined`** (final app; the dead call is gone) |

### A5. Corrected negative control

| Row | Chromium `file` | Chromium `http` | Firefox `file` | Firefox `http` | Observation on P3-C |
| --- | --- | --- | --- | --- | --- |
| S4-20 | pass | pass | pass | pass | P3-A seed already detaches/removes; connected = 1, stale = 0 |
| S4-21 | pass | pass | pass | pass | Frame invariant already held via host clear |
| S4-22 | pass | pass | pass | pass | Connected = cell count, stale = 0 |
| S4-23 | pass | pass | pass | pass | One runner frame/channel already process-lifetime |
| S4-24 | pass | pass | pass | pass | Deleted wrappers disconnected and handlers detached by P3-A |
| S4-25 | **fail** | **fail** | **fail** | **fail** | Editor display `block` vs expected `none` after rerender |

This is the corrected classification claimed by the coder: only the Markdown visibility row is a
behavioral discriminator against P3-C; the 50-cycle rows are bounds/locks (QA-P3D-03).

### A6. Independent mutant re-run (final app, `%TEMP%` copies, `NB_APP_PATH`)

Each mutant differed by exactly one hunk (verified with `git diff --no-index --numstat`); the
repository app blob stayed `408e1113…` and the negative-control blob stayed `1ac6fd30…`.

| Mutant | Change | Result | Rows caught / observation |
| --- | --- | --- | --- |
| 1 | Remove `editor.off('change', …)` | **12 failed / 12 passed** | S4-20 **150** stale, S4-22 **150** stale, S4-24 **2** stale (all four combinations) |
| 2 | Remove `renderCells` Markdown hide | **4 failed / 20 passed** | S4-25 on all four combinations |
| 3 | Make `disposeOutput` a no-op | **4 failed / 20 passed** | S4-21 on all four combinations |
| 4 | Remove only the explicit wrapper removal | **24/24 passed** | **Survivor**; `container.innerHTML = ''` disconnects every wrapper, so this line is defensive |
| 5 | Remove only the six reference nullings | **24/24 passed** | **Survivor**; reference nulling is not directly observable (documented limit) |

The no-off mutant now fails more than the minimum requested: S4-20/S4-22/S4-24 all detect the
retained handlers. This closes QA-P3D-02's missing assertion and confirms the S4-24 check observes
the deleted editors' actual handlers (stale = 2), not a disposal-call count.

### A7. Finding dispositions

- **QA-P3D-01 — CLOSED.** The app no longer calls `toTextArea`; the harness no longer creates or
  counts a `toTextArea` method. The replacement hook tracks real constructor instances and their
  `on/off` change handlers, including the boot render (probe: tracked = 1 at boot). The previous
  "behaviorally identical mutant fails 8 rows" artifact is gone: the no-off mutant fails for a real
  stale-handler reason, and the final app's only app delta is the dead-call deletion.
- **QA-P3D-02 — CLOSED.** S4-24 now asserts `connected === 1` and `staleHandlers === 0` after
  deleting a cell, and the no-off mutant fails S4-24 with stale = 2. The handler-detach assertion is
  meaningful; S4-20/S4-22 add the same invariant across 50 cycles.
- **QA-P3D-03 — CLOSED AS DOCUMENTED LIMIT.** Retention remains wrapper/handler/DOM/global-listener
  accounting, not heap/GC proof; reference nulling survives a mutant and is code-reviewed only, and
  the explicit wrapper-removal line survives because the container clear disconnects wrappers. The
  record and addendum now state this and the corrected pre-green control (4 failed / 20 passed).
  The 50-cycle rows are bounds/locks; S4-25 is the only behavioral discriminator against P3-C.
- **QA-P3D-04 — CLOSED AS DOCUMENTED.** The pre-existing `switchToTab` 120 ms settle remains; the
  spec itself has no fixed sleep and the stability run is 120/120. No further action.
- **QA-P3D-05 — CLOSED AS DOCUMENTED.** The stale-completion clear at line 3246 still uses
  `innerHTML = ''` (no frame can be present under the executor/render split), and listener
  instrumentation is global-only. Both are recorded residuals, not regressions.

### A8. New informational documentation nit (non-blocking)

**QA-P3D-06 (Informational — stale wording, no behavior change).** The remediation's substantive
corrections are present (design note, row assertions, negative-control count, residual bullet), but
the following stale references remain:

1. `docs/remediation/Notebook_Studio_Phase3_Handoff.md` §15.1 G3-21 still lists `toTextArea` in the
   required outcome, while §15.2 correctly says CodeMirror 5 has no usable `toTextArea` and the app
   removed the call.
2. Handoff §15.3 S4-20's scenario still says "instrumentation installed after boot"; the hook is now
   installed **before** page scripts.
3. Record §4.5 still says "post-boot CodeMirror constructor/`toTextArea` counters"; the counter no
   longer exists and the hook is pre-boot.
4. Record §4.7 still calls S4-20/S4-24/S4-25 "the disposal/visibility discriminators", contradicting
   the corrected §4.6/§4.8 and the observed 4-failed control (only S4-25 discriminates). The spec
   header comment (lines 6–9) also still says `fromTextArea`/`toTextArea` are wrapped after boot.
   Record §4.8's mutant note says "S4-20/24, 150 stale handlers"; the observed result is
   S4-20/S4-22/S4-24 with 150/150/2.

These are documentation-only; the app and tests are correct. Recommend the record owner correct the
four locations before final G3 documentation freeze. This nit does not reopen QA-P3D-01..05 and does
not change the PASS verdict.

### A9. Gate G3 status (unchanged)

Gate G3 is **not declared** by this report or by the coder. P3-D contributes the 50-cycle
retention/teardown bounds and the Markdown visibility fix. P3-E (SQL scope/timeouts and Python/JS
timeouts) and P3-F (static guards/docs) remain unimplemented and unverified, so G3 stays open.

### A10. Amended decision

**P3-D QA/QC verdict: PASS.** The remediation removes the synthetic `toTextArea` evidence, replaces
it with real wrapper/handler tracking that includes boot editors, makes the 50-cycle and S4-24
assertions meaningful, and corrects the negative-control classification to 4 failed / 20 passed
(S4-25 only). All five original findings are closed or accepted as documented limits; the only
remaining item is the Informational documentation wording in QA-P3D-06. The only repository change
from this review is this report's addendum.

---

## Addendum 2 (2026-12-03) — AUD-P3D-01/02 closure review on `7bbcf12`

**P3-D QA verdict remains PASS**, but this addendum does **not** certify full closure of both auditor
findings: AUD-P3D-01 is closed for the reported failure/no-editing-affordance path with a documented
empty-source residual, and AUD-P3D-02 is only partially closed (two stale references remain). Both
residuals are non-blocking and do not change the PASS verdict for the application.

### B1. Identity, scope and a note on the moving tree

- Reviewed submission: HEAD **`7bbcf12898733464ac3aa5d5a731d3ad89bf6a75`** ("Phase 3 P3-D auditor
  remediation: gate Markdown hide on a rendered block (AUD-P3D-01/02)") on top of `343d04c`
  (auditor decision), `efd860b` (QA closure), `a224076`, `51065de`. At the start of this review the
  working tree was clean.
- Final app: blob **`43b84e3a53026fa7c7b598312a590eae3b2038a0`**, CRLF working-tree SHA-256
  **`7203EFD123E64E9E0C2B47DE994EF5244ED63B4C6D9AEA86DCC6C3D7510909D1`**, **206,967** bytes,
  **5,195** CRLF pairs, **5,196** lines. Verified directly on the checked-out file before the tree
  moved.
- `git diff 343d04c..7bbcf12 -- scripts/notebook-studio.html` is the Markdown gate only: **7
  insertions / 4 deletions** in `renderCells`. No storage/schema/export/Bus/queue/run-all/P3-A-guard
  or formatter change; no app test hook.
- During verification the parent workflow advanced the branch to P3-E (`5d98caa`, then `68d0841`)
  and left P3-E edits in the tree. To keep the P3-D review pinned and avoid testing a moving
  application, all candidate runs below used `NB_APP_PATH` pointed at a **byte-exact extraction of
  blob `43b84e3…`** (`git hash-object --no-filters` = `43b84e3…`, 201,772 LF bytes). The P3-D spec
  at `7bbcf12` is unchanged in the tree, and the P3-E helper additions are outside the
  `installRetentionCounters`/`installCodeMirrorCounters`/`retentionSnapshot` functions used by this
  spec.

### B2. Gate semantics and empty-source probe

The new predicate is:

```js
const hasMarkdownOutput = cell.outputModel && Array.isArray(cell.outputModel.blocks) &&
  cell.outputModel.blocks.some(function(block) { return block && block.type === 'markdown'; });
if (cell.language === 'markdown' && hasMarkdownOutput && cell.isEditingMd !== true) { ... hide ... }
```

- A failed Markdown run stores only error/raw blocks → `hasMarkdownOutput` false → editor stays
  visible. This is the AUD-P3D-01 failure path and is now fixed and tested.
- A successful **non-empty** Markdown run stores a `markdown` block → hides after rerender (S4-25
  still passes).
- A successful **empty-source** run also stores a `markdown` block (with empty HTML) → the gate still
  hides the editor after a rerender. My probe on the exact candidate (Chromium, `file://`, one empty
  Markdown cell):

| Step | Editor wrap | Rendered views | View text | Prompt |
| --- | --- | --- | --- | --- |
| After Run | `block` | 1 | empty | `[1]` |
| After adding a JS cell (rerender) | **`none`** | 1 | empty | `[1]` |
| Double-click the empty rendered view | `block` | 1 | empty | `[1]` |

No page/console errors. Thus the empty successful-render variant is still hidden after rerender, but
the empty `.markdown-rendered-view` remains and its double-click restores the editor (the auditor's
"empty view is still clickable" alternative). The coder's summary that "failed/empty output keeps the
editor" is overbroad: it is true for failed output, not for empty successful output. S4-25b covers
only the failed case; no automated row covers the empty-source rerender or clickability.

### B3. Evidence (exact candidate app, no concurrent suite)

| Check | Result |
| --- | --- |
| P3-D matrix, exact `43b84e3…` app | **28/28 passed** (1.2 m): 14 Chromium, 14 Firefox; 14 `file`, 14 HTTP |
| S4-25 successful Markdown visibility | **4/4 passed** (hide after run/rerender, dblclick shows, rerun hides) |
| S4-25b failed Markdown visibility | **4/4 passed** (`[!]`, no rendered view, editor visible before/after rerender) |
| Negative control, byte-exact P3-C app | **4 failed / 24 passed** (1.5 m): S4-25 only on all four combinations; S4-25b is pre-green (P3-C never hides) |
| Over-broad-hide mutant (gate replaced by `cell.outputModel`) | **4 failed / 24 passed** (1.7 m): **S4-25b fails 4/4**; S4-25 still passes |
| Stability `--repeat-each=5`, P3-D | **140/140 passed** (5.2 m): 35 per combination |
| Exact-app identity | blob `43b84e3…`; temp extraction re-hashed before/after; repo P3-D files untouched |

The no-off / Markdown-hide / no-op-`disposeOutput` mutants from the prior QA remain as previously
recorded (150/150/2 stale handlers, S4-25, S4-21 respectively); the wrapper-removal-only and
ref-null-only mutants still survive as documented residuals.

### B4. AUD-P3D-01 disposition — CLOSED for the failure path; empty-source residual

**Closed:** the failure path (DOMPurify unavailable → `[!]`, error/raw output, no
`.markdown-rendered-view`) now keeps the editor visible before and after a structural rerender.
S4-25b locks this on all four combinations, and the over-broad-hide mutant fails S4-25b 4/4. The
successful non-empty path still hides the editor (S4-25 4/4).

**Residual (Informational, non-blocking):** an empty successful Markdown run still hides the editor
after a rerender; the empty rendered view is present and double-click recovers it. The coder's
"failed/empty keeps the editor" statement is inaccurate for the empty case, and S4-25b does not
cover the empty-source rerender/clickability the auditor's recommendation mentioned. This is a
one-click recovery, not the unreachable-editor regression the auditor classified, so it does not
reopen the finding as a blocking defect; it should be added as a test/residual or the gate extended
with a non-empty-source check if literal parity with the recommendation is required.

### B5. AUD-P3D-02 disposition — PARTIALLY CLOSED (two stale references remain)

Fixed at `7bbcf12`:

1. Handoff §15.1 G3-21 no longer requires `toTextArea` (line 588 now says handler off, wrapper
   removal, refs nulled; CodeMirror 5 has no usable `toTextArea` for div-created editors).
2. Record §4.5 now describes the pre-boot CodeMirror constructor/`on`/`off` hook (no post-boot
   `toTextArea` counters).
3. Record §4.7 now classifies S4-20/21/22/23/24 as bounds/locks and S4-25 as the observable
   discriminator.
4. The spec header now describes the property hook and `on/off` handler tracking, not
   `fromTextArea`/`toTextArea` wrapping.

Still stale (verified in the `7bbcf12` tree):

1. Handoff §15.3 S4-20 scenario still says "instrumentation installed after boot" (line 639); the
   hook is pre-boot.
2. Record §4.8 still says "removing `off('change')` is caught (S4-20/24, 150 stale handlers)"
   (line 612); the observed rows are S4-20/S4-22/S4-24 with 150/150/2 stale handlers.
3. Record §4.9 says the "S4-20/S4-24 wording" was corrected in the handoff, but the handoff S4-20
   scenario remains as above.

These are documentation-only; they do not affect the app, tests or negative-control result. The
auditor should correct the two/three lines before a final G3 documentation freeze.

### B6. Gate G3 status (unchanged)

Gate G3 is **not declared**. P3-D supplies the 50-cycle retention/teardown bounds, the failure-path
Markdown affordance fix and the corrected control classification. P3-E (SQL scope/timeouts,
runtime timeouts) is now being implemented outside this review; P3-F (static guards/docs) remains.
This addendum neither declares nor closes G3.

### B7. Decision

**P3-D QA verdict: PASS (unchanged).** The application change is confined to the Markdown gate and
is correct for the auditor's failure/no-affordance case; S4-25 and S4-25b pass 4/4, the corrected
control is 4 failed / 24 passed (S4-25 only), the over-broad-hide mutant is caught 4/4 by S4-25b, and
stability is 140/140. **Full closure of AUD-P3D-01/02 is not certified:** the empty successful-render
case still hides the editor (recoverable via the empty view; untested), and two stale documentation
references remain. Both are non-blocking residuals; no application rollback or further P3-D code
change is required for the PASS verdict.

---

## Addendum 3 (2026-12-03) — final P3-D residual closure on `31d07ae`

**P3-D QA verdict remains PASS.** The empty-source residual (AUD-P3D-01) is **CLOSED**: the editor
now stays visible for empty Markdown before and after a rerender, the empty view is present, and the
no-source-gate mutant is caught 4/4. AUD-P3D-02 is **substantively closed**, but one informational
stale sentence remains in the record's §4.8 post-remediation evidence paragraph; literal "all doc
lines corrected" is therefore not achieved.

### C1. Identity and scope

- Reviewed submission: HEAD **`31d07aeaa22ba1ddd22103939f22725016cc7acf`** ("Phase 3 P3-D residual +
  P3-E QA docs: empty-source Markdown keeps editor; wording fixes") on top of `3416c4c` (P3-E QA
  report), `bf2b91d` (prior P3-D closure), `68d0841` (P3-E), `7bbcf12`. Working tree was clean at the
  start and end of these runs.
- Final app: blob **`511778be5308db66320b0b2dc98784a6daf71412`**, SHA-256
  **`1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`**, **210,242** bytes,
  **5,270** CRLF pairs, **5,271** lines.
- `git diff 3416c4c..31d07ae -- scripts/notebook-studio.html` is the Markdown gate only: **5
  insertions / 4 deletions**. `git diff 7bbcf12..31d07ae` also contains the already-reviewed P3-E
  changes (121/46); the only P3-D delta is `hasMarkdownSource` and its comment.
- All evidence below used `NB_APP_PATH` pointed at a byte-exact extraction of blob `511778be…`
  (`git hash-object --no-filters` verified, 204,972 LF bytes) so the result is pinned to this app.

### C2. Gate semantics and empty-source behavior

```js
const hasMarkdownOutput = cell.outputModel && Array.isArray(cell.outputModel.blocks) &&
  cell.outputModel.blocks.some(function(block) { return block && block.type === 'markdown'; });
const hasMarkdownSource = String(cell.content || '').trim().length > 0;
if (cell.language === 'markdown' && hasMarkdownOutput && hasMarkdownSource && cell.isEditingMd !== true) { ... }
```

An independent probe on the exact app (Chromium, `file://`, one empty Markdown cell):

| Step | Editor wrap | Rendered views | View text | Prompt |
| --- | --- | --- | --- | --- |
| After Run | `block` | 1 | empty | `[1]` |
| After adding a JS cell (rerender) | **`block`** | 1 | empty | `[1]` |

No page/console errors. The empty-source case now keeps the editor visible while preserving the
empty rendered view.

### C3. Evidence (exact candidate app, no concurrent suite)

| Check | Result |
| --- | --- |
| P3-D matrix | **32/32 passed** (1.2 m): 16 Chromium, 16 Firefox; 16 `file`, 16 HTTP |
| S4-25 non-empty success | **4/4** — hides after run/rerender; dblclick shows; rerun hides |
| S4-25b failed Markdown | **4/4** — `[!]`, no view, editor visible before/after rerender |
| S4-25c empty Markdown | **4/4** — empty view present, editor visible before/after rerender |
| Negative control, byte-exact P3-C app | **4 failed / 28 passed** (1.2 m): S4-25 only on all four combinations; S4-25b/25c pre-green |
| No-source-gate mutant (`hasMarkdownSource = true`) | **4 failed / 28 passed** (1.0 m): **S4-25c fails 4/4**; S4-25/25b pass |
| Full committed matrix | **512/514**, two Firefox P3-E `S4-27` rows timed out at `page.waitForSelector` (60 s) in this run; all P3-D rows green. This is not counted as a pass; the coder's clean rerun was 514/514. |
| Identity / diff check | exact-app blob `511778be…`; `git diff --check` exit 0; no app/test change by QA |

### C4. AUD-P3D-01 — CLOSED

The failure path (DOMPurify unavailable) keeps the editor visible (S4-25b 4/4), the empty-source
path keeps the editor visible with the empty view present (S4-25c 4/4 and the probe above), and the
successful non-empty path still hides it (S4-25 4/4). The no-source-gate mutant is caught by S4-25c
on every combination. The prior empty-source residual is resolved.

### C5. AUD-P3D-02 — substantively closed; one stale sentence remains

Corrected and verified at `31d07ae`:

1. Handoff §15.3 S4-20 now says "instrumentation installed before page scripts" (line 639).
2. Record §4.8 QA-P3D-03 bullet now says S4-20/S4-22/S4-24 with **150/150/2** stale handlers
   (line 603).
3. Handoff §16.3 negative-control blob is now the P3-E parent `43b84e3a…` (line 757).
4. Record identity now names the final app `511778be…`; QA-P3E-01 timeout-log wording corrected;
   spec header and record §4.5/§4.7 remain corrected from the previous round.

Remaining stale line: record §4.8's post-remediation evidence paragraph (line 616) still says
"removing `off('change')` is caught (S4-20/S4-24, 150 stale handlers)". The observed rows are
S4-20/S4-22/S4-24 with 150/150/2. This is documentation-only and does not affect the app or tests;
the cycle-log historical entries retain the older wording but are explicitly superseded by later
entries, whereas this record paragraph is current evidence and should be corrected.

### C6. Gate G3 status (unchanged)

Gate G3 is **not declared**. P3-D's 50-cycle bounds, the failure/empty Markdown affordance and the
final P3-D matrix are green; P3-F (static guards/docs) remains, and P3-E is outside this review.
This addendum neither declares nor closes G3.

### C7. Decision

**P3-D QA verdict: PASS (unchanged).** The empty-source residual is closed, S4-25/25b/25c are 4/4,
the negative control is 4 failed / 28 passed (S4-25 only), and the no-source-gate mutant is caught
4/4. AUD-P3D-02 is closed for the substantive/binding corrections, with one informational stale
sentence remaining in record §4.8 (line 616). No further P3-D application change is required; the
full-matrix attempt was 512/514 solely on two P3-E Firefox selector timeouts, while P3-D remained
32/32.
