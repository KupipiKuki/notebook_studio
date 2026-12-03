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
