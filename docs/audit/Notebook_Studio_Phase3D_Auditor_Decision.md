# Notebook Studio — Phase 3 P3-D independent auditor decision (teardown and 50-cycle retention; Gate G3 evidence status)

Auditor: independent (spawned reviewer; not the P3-D coder and not QA/QC). Date: 2026-12-03.
Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD `efd860b0` ("QA/QC (independent): Phase 3
P3-D QA-P3D-01..05 closure"), working tree clean. Chain reviewed: `9b1e28c` (`origin/wp/phase1`,
Phase 2 complete, Gate G2) → `97d8753` (P3-C) → `e5c1b2a` (P3-C remediation) → `188075b` (P3-C
auditor APPROVE, G3 not declared) → `9d6b6ec` (P3-D binding addendum) → `51065de` (P3-D) →
`62f6adc` (QA report) → `a224076` (P3-D QA remediation) → `efd860b` (QA closure).

Governing documents (read, not modified): `notebook_studio_remediation_plan.md` §6 and Gate G3;
`docs/remediation/Notebook_Studio_Phase3_Handoff.md` §15 (P3-D addendum, including the disposal
implementation note and the corrected control classification);
`docs/remediation/Notebook_Studio_Phase3_Implementation_Record.md` §4 including §4.8;
`docs/audit/Notebook_Studio_Phase3D_QAQC.md` including its amended-PASS addendum; prior format
`docs/audit/Notebook_Studio_Phase3C_Auditor_Decision.md`.

Application under review: `scripts/notebook-studio.html`, git blob
`408e111399ee7709903c1a80013f4a22540bfe49`, SHA-256
`9531B48F168D6F9DA3B8D3F9D6716919FAAE5C98701FFABC4709217D9B244F99`, 206,703 bytes, 5,192 CRLF
pairs, 5,193 lines — independently re-derived before and after every run.

**P3-D decision: APPROVE WITH FINDINGS.**

> The P3-D teardown/retention change is accepted for its scope. `disposeCellInstance` is the single
> disposal path (change handler off, wrapper removal, output teardown, references nulled);
> `renderCells` disposes every instance before clearing the map; `disposeOutput` blanks preview
> `srcdoc` documents and clears the host on run start, per-cell Clear Output, Clear All and
> disposal; the single runner frame and BroadcastChannel are never recreated; the Markdown visibility
> flag is transient and the normal success/rerender flow is honoured. No storage, schema, export,
> Studio Bus, P3-B queue, P3-C run-all, P3-A generation/ownership guard, persisted field, app test
> hook or successful-output formatter changed. P3-D is 24/24, the byte-exact P3-C control is 4 failed
> / 20 passed (S4-25 only), and all required regressions, stability, full matrix, rollback, list,
> inline and parse/diff checks are green. Two findings are non-blocking: **AUD-P3D-01** (Low, a
> Markdown editing-affordance regression in the failed/empty-output rerender path) and
> **AUD-P3D-02** (Informational, stale P3-D wording in the binding addendum/record/spec header, i.e.
> QA-P3D-06).

**Gate G3 status: NOT DECLARED.** P3-D supplies the 50-cycle retention/teardown evidence. P3-E
(SQL scope/timeouts and Python/JS timeouts) and P3-F (static guards/documentation) remain
unimplemented and unverified. The retention evidence is bounded DOM/wrapper/handler/global-listener
accounting, not heap/GC proof. Neither the coder, QA, nor this report declares G3.

---

## 1. Decision and findings summary

### 1.1 P3-D (N18/N19): APPROVE WITH FINDINGS

The implementation matches handoff §15.2 and the corrected record §4.2/§4.8:

- **Full disposal.** `disposeCellInstance(inst)` detaches the app's `change` handler, removes the
  CodeMirror wrapper when attached, calls `disposeOutput`, and nulls `editor`, `card`, `outputEl`,
  `headerEl`, `cellData` and `changeHandler`. `renderCells` calls it for every instance, then clears
  `cellInstances`, then clears the host. It is the only disposal function; `editor.getWrapperElement`
  and `cellInstances.clear` occur only there/`renderCells` (lines 2804–2821, 2843–2846).
- **Preview teardown.** `disposeOutput(outputEl)` sets every `iframe.srcdoc` to `''` in a
  `try/catch`, then clears the output host. It is called from instance disposal (2814), per-cell
  Clear Output (3017), run start (3171) and Clear All (4062).
- **Markdown visibility.** `executeMarkdown` sets `isEditingMd = false` only after a successful
  non-empty render (3944–3950); the rendered view's double-click sets it `true` (1882–1883);
  `renderCells` hides the editor for a restored Markdown output when `isEditingMd !== true`
  (2965–2968). The flag is transient and excluded from `toPersistedCell` (2144–2157); QA-S2-03
  passes.
- **Process-lifetime invariants.** `ensureJsRunner` is idempotent and the Studio Bus
  `BroadcastChannel` is constructed once at startup; P3-D does not touch either (3618–3682,
  4905). S4-23 counts exactly one of each after 50 tab switches/cycles on the candidate and the
  P3-C control.

The negative control confirms that only S4-25 is a behavioural discriminator against P3-C. S4-20,
S4-21, S4-22, S4-23 and S4-24 are pre-green bounds/locks: P3-A already detached handlers and removed
wrappers; `innerHTML = ''` already bounded preview frames; the runner frame/channel were already
process-lifetime. This is the corrected classification in the addendum and record §4.6/§4.8.

### 1.2 Findings

- **AUD-P3D-01 (Low, application edge, non-blocking):** the `renderCells` hide predicate is too
  broad. It hides the Markdown editor whenever the cell is Markdown, any `outputModel` exists and
  `isEditingMd !== true` — including a failed render whose output is only an error/raw block, and an
  empty successful render. The only setter of `isEditingMd = true` is a double-click on
  `.markdown-rendered-view`, which does not exist on the failure/raw output. After a failure plus any
  structural rerender the source editor is unreachable until reload (or a language toggle); content
  is persisted, so this is not data loss. Details and probe evidence in §10.
- **AUD-P3D-02 (Informational, documentation):** the binding addendum, record and spec header still
  contain pre-remediation wording: handoff §15.1 G3-21 lists `toTextArea`; §15.3 S4-20 says
  "instrumentation installed after boot"; record §4.5 says "post-boot CodeMirror
  constructor/`toTextArea` counters"; record §4.7 still calls S4-20/S4-24 "disposal/visibility
  discriminators"; the spec header says `fromTextArea`/`toTextArea` are wrapped after boot; record
  §4.8 says "S4-20/24, 150 stale handlers" (observed: S4-20/S4-22/S4-24, 150/150/2). This is
  QA-P3D-06, independently confirmed. No app/test change.

### 1.3 Scope of this decision

This report decides P3-D only. It does not close G3, does not review P3-E/P3-F, and does not
re-open QA-P3D-01..05 (all independently verified closed) or QA-P3D-06 (documentation-only, still
open as AUD-P3D-02).

---

## 2. Method and commands (independently re-derived, not trusted from the record)

Read in full: plan §6/G3; handoff §15; record §4; QA report and its amended-PASS addendum; prior
P3-C auditor decision. Then:

1. Re-derived the app identity, line/CRLF counts and all diffs; inspected the complete
   `1ac6fd30…` (pre-P3-D blob) → HEAD blob delta hunk by hunk, plus `51065de..a224076` and
   `a224076..HEAD`.
2. Read `tests/phase3-d-retention.spec.js` and the P3-D additions to `tests/helpers.js` line by
   line: row coverage, assertions, `.skip`/`.only`/`fixme`, fixed sleeps, counter installation,
   boot tracking and the `NB_APP_PATH` control path.
3. Ran every required command sequentially in one background PowerShell shell, first attempt, no
   concurrent browser suite, `--workers=4`:
   - `npx playwright test tests/phase3-d-retention.spec.js --project=chromium --project=firefox --workers=4 --reporter=list`
   - the same spec with `$env:NB_APP_PATH='C:\Users\jmc53\AppData\Local\Temp\opencode\notebook-studio-pre-p3d.html'`, then removed the variable
   - P3-A (`tests/phase3-determinism.spec.js`), P3-B (`tests/phase3-b-pyodide-queue.spec.js`),
     P3-C (`tests/phase3-c-run-all.spec.js`), P2-B (`tests/phase2b-js-isolation.spec.js`),
     P2-A (`tests/phase2-security.spec.js` + `tests/phase2-qa-strengthening.spec.js`)
   - full matrix `npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list`
   - stability `tests/phase3-d-retention.spec.js --repeat-each=5`
   - rollback `tests/phase1-rollback.spec.js`, `npx playwright test --list`,
     `node tests/check-inline-syntax.mjs`, `node --check` on the spec/helpers and
     `git diff --check`.
4. Built four `%TEMP%` app mutants (repository blob never changed), each differing by one hunk,
   and ran the P3-D spec against each via `NB_APP_PATH`: (a) remove `off('change')`; (b) remove the
   `renderCells` Markdown hide; (c) make `disposeOutput` a no-op; (d) remove only the explicit
   wrapper-removal lines.
5. Ran read-only browser probes against the candidate and the P3-C control: boot tracking, the
   successful Markdown edit/rerender/rerun flow, the failed/empty Markdown rerender path, and the
   HTML preview run/clear path.
6. Re-hashed the app, the temp control and the repository before/after; verified the working tree
   contains only this report.

The literal command `git diff 1ac6fd30..HEAD -- scripts/notebook-studio.html` cannot run because
`1ac6fd30` is a Git blob, not a commit (`git cat-file -t` = blob). I used the equivalent
`git diff 1ac6fd30a37f003dc9231433c1147ec84534436d 408e111399ee7709903c1a80013f4a22540bfe49` and
the commit range `188075b..HEAD`; both are the same +57/−17 in seven hunks.

### 2.1 Exact counts

| Check | Result |
| --- | --- |
| P3-D spec (6 rows × 2 origins × 2 browsers) | **24/24 passed** (57.6 s): 12 Chromium, 12 Firefox; 12 `file://`, 12 HTTP; 6 per combination |
| Negative control, byte-exact P3-C app (blob `1ac6fd30…`) | **4 failed / 20 passed** (58.2 s): **S4-25 only**, all four combinations; S4-20/21/22/23/24 pass as documented pre-green bounds/locks |
| P3-A regression (`phase3-determinism.spec.js`) | **28/28 passed** (27.9 s) |
| P3-B regression (`phase3-b-pyodide-queue.spec.js`) | **24/24 passed** (29.5 s) |
| P3-C regression (`phase3-c-run-all.spec.js`) | **28/28 passed** (22.4 s) |
| P2-B regression (`phase2b-js-isolation.spec.js`) | **66/66 passed** (39.7 s) |
| P2-A regression (`phase2-security` + `phase2-qa-strengthening`) | **82/82 passed** (32.2 s) |
| Full committed matrix | **486/486 passed** (5.5 m) at `--workers=4`: 243 Chromium, 243 Firefox |
| Stability, P3-D `--repeat-each=5` | **120/120 passed (4.1 m): 60 per browser, 60 per origin, 30 per combination** |
| Rollback compatibility | **2/2 passed (4.5 s)** |
| `npx playwright test --list` | **486 tests in 10 files** |
| Inline syntax (`node tests/check-inline-syntax.mjs`) | **OK (163,523 chars)** |
| Spec/helpers parse and `git diff --check` | **OK / exit 0** |

No retries, timeouts, socket/CDN console failures or retried passes occurred; `retries` is 0 outside
CI and the logs contain no `retry #`/`Timeout of`/`ERR_SOCKET`/`ERR_CONNECTION` line.

---

## 3. Identity (independently re-derived)

| Artifact | Git blob | SHA-256 | Bytes | CRLF pairs | Lines |
| --- | --- | --- | ---: | ---: | ---: |
| **P3-D candidate (HEAD `efd860b`, working tree)** | **`408e111399ee7709903c1a80013f4a22540bfe49`** | **`9531B48F168D6F9DA3B8D3F9D6716919FAAE5C98701FFABC4709217D9B244F99`** | **206,703** | **5,192** | **5,193** |
| Pre-P3-D (P3-C approved), CRLF reconstruction from blob | `1ac6fd30a37f003dc9231433c1147ec84534436d` | `5D0CAC7CCDCDA0A5444AE9B848A77ED9D7F239F24391320BCA5AAE570864B9E8` | 205,218 | 5,152 | 5,153 |
| Negative-control temp copy (LF, blob-exact) | `1ac6fd30a37f003dc9231433c1147ec84534436d` | `8BDE086BE843DD27086E9656C9FF234E15BB1DFBF5F3E516C6D4DD11A73CB8DA` | 200,066 | 0 | 5,153 |

The candidate Git blob is LF-normalised at 201,511 bytes; adding the 5,192 CRLF bytes gives the
206,703-byte working tree. `git cat-file -t 1ac6fd30` is **blob**, not commit. The pre-P3-D working
reconstruction hashes to the recorded `5D0CAC7C…`; the temp control hashes to `1ac6fd30…` and
`8BDE086B…` before and after the control run (unchanged). The QA-reviewed pre-remediation build
`fb6a3610…` (206,797 bytes) is superseded by `a224076`'s one-line removal; it is not the candidate.

The `a224076..HEAD` app diff is empty; HEAD's app is the QA-remediated candidate.

---

## 4. Contract and diff review

### 4.1 Diff confinement

`git diff 188075b..HEAD -- scripts/notebook-studio.html` is **+57/−17 in seven hunks**; the
blob-to-blob diff is identical. The hunks are confined to disposal/preview/Markdown:

| Old line | Area | Change |
| ---: | --- | --- |
| 1880 | Markdown rendered view | Double-click also sets `inst.cellData.isEditingMd = true`. |
| 2794 | Disposal/render | Adds `disposeCellInstance` (handler off, wrapper removal, `disposeOutput`, six refs nulled) and `disposeOutput` (blank `iframe.srcdoc`, clear host); `renderCells` disposes every instance, clears the map, then clears the host. |
| 2928 | Markdown restore | Hides `.cell-editor-wrap` after restoring a Markdown `outputModel` when `isEditingMd !== true`. |
| 2975 | Per-cell Clear Output | `outputBox.innerHTML = ''` → `disposeOutput(outputBox)`. |
| 3129 | Run start | `inst.outputEl.innerHTML = ''` → `disposeOutput(inst.outputEl)`. |
| 3905 | `executeMarkdown` success | Sets `isEditingMd = false` only after a successful non-empty render. |
| 4019 | Clear All | `inst.outputEl.innerHTML = ''` → `disposeOutput(inst.outputEl)`. |

`git diff 51065de..a224076 -- scripts/notebook-studio.html` is **exactly one deleted line**: the
guarded `editor.toTextArea()` call. No other app change. The final app has no `toTextArea` call and
the harness has no `toTextArea` counter.

### 4.2 Storage, schema, export, Bus, queue, run-all, P3-A guard

No hunk touches:

- storage keys, `SCHEMA_VERSION`, save/load/import/export shapes, recovery, autosave or
  `toPersistedCell` (the allowlist is unchanged; `isEditingMd`/`outputModel` were already transient);
- the Studio Bus (`gemini_studio_bus`), transfer queue, BroadcastChannel construction or message
  handling;
- the P3-B serialized Pyodide queue, sinks, loader and inspector sequence;
- the P3-C run-all snapshot/policy, summaries, Stop/Shift+F5 or failure propagation;
- the P3-A run generation, notebook/source/identity guard, `commitRun` or stale handling.

The only P3-A-area change in `renderCells` is the disposal loop/comment; the guard itself is
untouched and P3-A is 28/28. The single JS runner frame (`ensureJsRunner`) and BroadcastChannel are
not recreated.

### 4.3 Persistence, hooks, formatting

`toPersistedCell` still emits only `id`, `type`, `language`, `content`, `executionCount`; the diff
adds no persisted field and no new cell property. The app contains no `window.__`, `__retention`,
`__cmTrack`, `__cmCount`, `__test`, `data-test` or `NB_APP_PATH` reference; the only P3-D hooks are
Playwright init/`addInitScript` instrumentation. No output formatter/renderer changed; P2-B S3-05
(byte-identical console/`Out:` formatting) and the P2-A suites are green.

---

## 5. Semantics (adversarial source review)

### 5.1 Cell disposal

`disposeCellInstance` is the only teardown path. For every instance `renderCells` calls it, then
`cellInstances.clear()`, then `container.innerHTML = ''`. The function nulls exactly the six
instance references. An in-flight run keeps its own `cellData`/generation/`ctx` references; the
P3-A `isLive()`/`commitRun` guard decides ownership, so disposal cannot repaint a removed cell. The
stale branch only touches `currentInst` when `currentInst.cellData === cellData`, which cannot hold
after the map is cleared; the nulled refs are therefore not dereferenced on that path.

### 5.2 Preview disposal

`disposeOutput` blanks every preview iframe's `srcdoc` in a `try/catch`, then clears the host. It is
used on run start, per-cell Clear Output, Clear All and instance disposal. The HTML/CSS frames are
built only at commit/restore, so run start has already disposed the previous frame before a new one
can be added. The one clear not routed through the helper is the stale-completion branch at 3245
(`innerHTML = ''`); under the executor/guard split no preview frame can be present there (run start
disposed the previous output and a stale `ctx.add` is gated by `isLive()`), so no leak was observed.

### 5.3 Markdown visibility

The normal flow is correct: run a Markdown cell with non-empty source → `isEditingMd = false` and the
editor hides; the rendered view's double-click sets `true` and shows it; a structural rerender
restores the hidden state; a re-run hides it again. The flag is transient and never persisted. The
edge case in AUD-P3D-01 is the failure/empty path, where `renderCells` hides the editor even though
the restored output has no `.markdown-rendered-view` to double-click.

### 5.4 Runner frame and BroadcastChannel

`ensureJsRunner` returns the existing promise/frame; no P3-D path recreates it. The Studio Bus
BroadcastChannel is a single startup construction. S4-23 measures exactly one `[data-nb-js-runner]`
and one `BroadcastChannel` after 50 tab switches/cycles; the P3-C control passes the same row, so
the invariant predates P3-D and P3-D preserves it.

### 5.5 What is observable vs code-reviewed

| Guarantee | Evidence class |
| --- | --- |
| Change handler detached from disposed editors | **Observable**: harness wraps `on/off`; `staleHandlers === 0` in S4-20/S4-22/S4-24; no-off mutant fails with 150/150/2 stale handlers. |
| Wrapper disconnected / live wrapper count | **Observable**: `getWrapperElement().isConnected`; S4-20/22/24. |
| Global listener net growth bounded | **Observable** for `window`/`document`/`document.body`; S4-20/S4-22 ≤ 2. |
| Preview iframe counts | **Observable**: S4-21 exact 1/0; P2-A S2-05 verifies the restore placeholder/no frame. |
| Runner frame/BroadcastChannel count | **Observable**: S4-23 exact 1/1. |
| Reference nulling | **Code-reviewed only**: not directly observable; QA/record report a ref-null mutant survivor (not independently rerun here). |
| Per-element CodeMirror listeners | **Code-reviewed only**: die with the detached wrapper; the counter is global-only. |
| Blanking `srcdoc` actually stops pending work | **Code-reviewed/defensive**: the subsequent host clear/removal also destroys the browsing context. |
| "Single disposal path" | **Code-structural**: one function, but `container.innerHTML = ''` is also an effective wrapper disconnect, which is why the explicit-removal mutant survives. |

The harness itself retains tracked editors in `window.__cmTrack`, so the 50-cycle result is not a
heap/GC proof; it is live wrapper/handler/DOM/global-listener accounting plus code review.

---

## 6. Test integrity

- Six rows (`S4-20…S4-25`) × two origins × two browsers = **24 tests**. There is no `.skip`,
  `.only`, `fixme`, retry or fixed sleep in `tests/phase3-d-retention.spec.js`; the only fixed sleep
  reachable is the pre-existing `h.switchToTab` 120 ms editor-rebuild settle (helpers line 251–254,
  QA-P3D-04). Assertions are count/state based; no assertion depends on elapsed time.
- The cycles are real UI operations: 50 add/delete cycles (between-cell adder + delete action) in
  S4-20/S4-22, 50 HTML run/Clear Output cycles in S4-21, 25 add/delete pairs + 50 tab clicks in
  S4-23, real deletion/typing in S4-24, and real run/double-click/edit/rerender/rerun in S4-25.
  No synthetic counter increment substitutes for an operation.
- The instrumentation is test-only: `installRetentionCounters` is an init script wrapping
  `EventTarget.addEventListener/removeEventListener` and `BroadcastChannel`;
  `installCodeMirrorCounters` is a pre-boot lazy `window.CodeMirror` property hook wrapping the
  constructor and `on/off`. The app contains no hook.
- Assertions are not weakened by the remediation. S4-20 asserts `tracked > 0`, `connected === 1`,
  `staleHandlers === 0` and listener net ≤ 2; S4-22 adds `connected === cellCount`; S4-24 asserts
  `tracked >= 2`, `connected === 1`, `staleHandlers === 0` after a real deletion, then edits the
  survivor; S4-25 asserts exact `display` values through the full flow. The old harness-created
  `created - disposed`/`disposed >= 2` counters are gone.
- The negative control is honest: 4 failed / 20 passed, S4-25 only; the other five rows pass on
  P3-C and are documented bounds/locks. S4-21's "placeholder on restore" clause is not asserted in
  S4-21 itself, but P2-A S2-05 covers the restored placeholder/no-iframe behavior in the full suite;
  S4-21 does assert 1 frame while rendered and 0 after clear and at the end.

---

## 7. Negative control (byte-exact pre-P3-D app)

`$env:NB_APP_PATH='C:\Users\jmc53\AppData\Local\Temp\opencode\notebook-studio-pre-p3d.html'` (blob
`1ac6fd30…`), whole spec, both browsers/origins:

| Row | Chromium `file` | Chromium `http` | Firefox `file` | Firefox `http` | Observation on P3-C |
| --- | --- | --- | --- | --- | --- |
| S4-20 | pass | pass | pass | pass | P3-A seed already detaches/removes; `connected = 1`, `stale = 0`. |
| S4-21 | pass | pass | pass | pass | The host clear already bounded the frame count. |
| S4-22 | pass | pass | pass | pass | Global listener net bounded; connected = cell count. |
| S4-23 | pass | pass | pass | pass | Runner frame/channel already process-lifetime. |
| S4-24 | pass | pass | pass | pass | Deleted wrappers disconnected and handlers detached by P3-A. |
| S4-25 | **fail** | **fail** | **fail** | **fail** | Editor display `block` vs expected `none` after the first rerender (line 236); the failure is the missing Markdown visibility model. |

Total **4 failed / 20 passed**. The temp copy remained blob `1ac6fd30…` / SHA `8BDE086B…` before
and after. This is the corrected classification claimed by the record and QA; it is not a 12/12
control.

---

## 8. Independent mutants and boot probe

Each mutant is a `%TEMP%` copy of the candidate differing by one hunk (`git diff --no-index
--numstat`), identified by `git hash-object --no-filters`; the repository app stayed `408e1113…`.
All runs used Chromium + Firefox × `file`/`http`.

| ID | Mutation | Blob | Result | Rows / observation |
| --- | --- | --- | --- | --- |
| a | Remove `editor.off('change', …)` | `b4dd731f...` | **12 failed / 12 passed** | S4-20 **150** stale, S4-22 **150** stale, S4-24 **2** stale (all four combinations); the remaining rows pass. |
| b | Remove the `renderCells` Markdown hide | `edad2c7d...` | **4 failed / 20 passed** | S4-25 on all four combinations. |
| c | Make `disposeOutput` a no-op | `b9639779...` | **4 failed / 20 passed** | S4-21 on all four combinations. |
| d | Remove only the explicit wrapper-removal lines | `10dbc457...` | **24/24 passed** | Survivor: `container.innerHTML = ''` disconnects every wrapper; the explicit line is defensive, as documented. |

Mutant (d)'s survival is acceptable for this batch: the handler is detached before the host clear,
the map is cleared and the references are nulled, so no app handler or instance reference is
retained; the explicit removal is belt-and-braces. It does mean the "single disposal path" claim
should be read structurally, not as "wrapper removal is independently observable."

**Boot tracking probe** (real helpers, hook installed before `page.goto`, Chromium `file://`, one JS
cell at boot):

| State | Cells | tracked | connected | staleHandlers |
| --- | ---: | ---: | ---: | ---: |
| Immediately after boot | 1 | 1 | 1 | 0 |
| After adding a JS cell | 2 | 3 | 2 | 0 |
| After deleting the added cell | 1 | 4 | 1 | 0 |

The boot editor is tracked before any user action, so S4-24's `tracked >= 2` and the stale-handler
assertions observe real instances, not a post-boot counter gap.

**User-visible probe (candidate, Chromium `file://`; details in §10):**

| Scenario | Before rerender | After structural rerender | Control (P3-C) |
| --- | --- | --- | --- |
| Successful Markdown `# Hi` → add JS cell | hidden, 1 view | **hidden, 1 view**; double-click shows; edit survives; rerun hides | shown after rerender |
| Markdown failure (DOMPurify removed) → add JS cell | shown, 0 views, error/raw | **hidden, 0 views, error/raw; no visible editor** | shown, 0 views |
| Empty Markdown run → add JS cell | shown, 1 empty view | **hidden, 1 empty view**; double-click can recover | shown, 1 view |
| HTML preview run → clear | 1 frame | 0 frames after clear | same |

The normal success flow is correct; the failure/empty rows are AUD-P3D-01.

---

## 9. QA finding closure (independently verified)

| QA finding | Claimed closure | Independent verification | Status |
| --- | --- | --- | --- |
| QA-P3D-01 — `toTextArea` evidence was harness-created; addendum rationale wrong (Low) | App call removed; harness counter removed; constructor/`on`/`off` hook installed pre-boot; rows assert wrapper connectivity/stale handlers | `51065de..a224076` is exactly the one-line deletion; app and harness have no `toTextArea`; the boot probe tracks 1 editor before any action; the no-off mutant fails for real stale handlers. | **CLOSED** |
| QA-P3D-02 — S4-24 omitted the no-stale-handler assertion (Low) | S4-24 asserts `tracked >= 2`, `connected === 1`, `staleHandlers === 0` after deletion | Spec lines 207–213; no-off mutant fails S4-24 with **2** stale handlers on all four combinations. | **CLOSED** |
| QA-P3D-03 — 50-cycle retention is call accounting, not demonstrated reduction (Low) | Corrected control (4/20, S4-25 only); bounds/locks documented; ref-null and wrapper-removal survivors recorded | Control is 4/20; S4-20/21/22/23/24 pass on P3-C; wrapper-removal mutant survives; ref nulling is code-reviewed only. | **CLOSED AS DOCUMENTED LIMIT** |
| QA-P3D-04 — pre-existing 120 ms tab settle (Informational) | Documented; no fixed sleep in the spec | `switchToTab` lines 251–254; spec has no `waitForTimeout`; stability 120/120. | **CLOSED AS DOCUMENTED** |
| QA-P3D-05 — stale clear uses `innerHTML`; global-only listener counter (Informational) | Documented; no frame can be present on that path | Line 3245; run start disposes and `isLive()` gates stale writes; listener counter classifies only window/document/body. | **CLOSED AS DOCUMENTED** |
| QA-P3D-06 — stale wording in handoff/record/spec (Informational) | QA flagged; no doc correction committed | Handoff 588/639, record 543–544/578–579/610, spec 6–9 and cycle log 431/436 still stale. | **OPEN → AUD-P3D-02** |

The QA report's amended PASS is consistent with the app identity and the independently measured
counts; its "no application defect" statement did not cover the failure/empty Markdown rerender
affordance (AUD-P3D-01).

---

## 10. Findings (AUD-P3D-*)

### AUD-P3D-01 — Markdown editor can be hidden with no editing affordance after a failed or empty Markdown output — **Low** (application edge, non-blocking)

**Evidence.** `renderCells` hides the editor with one predicate (2965–2968):

```js
if (cell.language === 'markdown' && cell.outputModel && cell.isEditingMd !== true) {
  const editorWrap = cellCard.querySelector('.cell-editor-wrap');
  if (editorWrap) editorWrap.style.display = 'none';
}
```

It does not require a rendered Markdown block or a successful render. A failed Markdown run stores
`outputModel = { blocks: [error, raw] }` (`executeMarkdown` catch 3951–3957; `commitRun` 3272). The
only code path that sets `isEditingMd = true` is the double-click handler on
`.markdown-rendered-view` (1882–1883), and a failed/raw output has no such view. An empty successful
run has an empty rendered view but the same hide applies on rerender (and the editor was left
visible by `executeMarkdown` because `code.trim().length === 0`).

My probe on the final candidate (Chromium `file://`, synthetic storage):

1. Seed `# Hi`; remove `window.DOMPurify`; run → prompt `[!]`, editor `block`, 0 rendered views,
   output contains `Markdown output withheld: HTML sanitizer unavailable` and the raw source.
2. Double-click the output → still `block`, 0 views (no affordance).
3. Add a JS cell (structural rerender) → editor `display: none`, 0 views, output restored; the
   CodeMirror is not visible. The same steps on the P3-C control leave the editor `block` after the
   rerender.

The empty-source variant behaves the same on rerender (`display: none`, one empty view; a
double-click on the empty view can recover). A language switch that leaves a non-Markdown
`outputModel` on a cell changed to Markdown has the same predicate risk. `Markdown visibility` is a
P3-D contract; the normal success path is correct, but this edge is a user-visible regression from
P3-C in the fail-closed path the app explicitly supports (P2-A QA-S2-01, P3-C S4-18).

**Impact.** After a Markdown render failure (for example, the CDN sanitizer is unavailable) followed
by any add/delete/tab rerender, the user sees the withheld error and raw source but cannot edit the
cell in place; the source editor is hidden with no rendered view to double-click. Content is
persisted and a reload (or a language toggle) restores the editor, so this is not data loss. It is
Low and non-blocking for P3-D, but should be fixed before a G3 documentation freeze.

**Recommendation (application + test).** Gate the hide on a successful non-empty rendered Markdown
output (for example, a transient `mdRendered` flag set only by the success path, or a check that
`outputModel.blocks` contains a `markdown` block and the source is non-empty), or provide a
double-click-to-edit affordance on the restored Markdown cell output even when the render failed.
Add an S4-25 sibling that runs a failing/empty Markdown cell, rerenders, and asserts the editor is
visible (and, for the empty case, that the empty view is still clickable). No storage/schema change.

### AUD-P3D-02 — P3-D addendum/record/spec comments still describe the pre-remediation `toTextArea`/post-boot evidence — **Informational** (documentation)

**Evidence.** Independent of QA, the current binding/record/spec text still says:

1. Handoff §15.1 G3-21 lists `toTextArea()` in the required outcome (`docs/remediation/Notebook_Studio_Phase3_Handoff.md` line 588), while §15.2 correctly says CodeMirror 5 has no usable
   `toTextArea` for div-created editors and the final app removed the call.
2. Handoff §15.3 S4-20 says "instrumentation installed after boot" (line 639); the hook is now
   installed before page scripts.
3. Record §4.5 says "post-boot CodeMirror constructor/`toTextArea` counters" (lines 543–544); the
   counter no longer exists and the hook is pre-boot.
4. Record §4.7 still calls S4-20/S4-24/S4-25 "the disposal/visibility discriminators" (lines
   578–579), contradicting the corrected 4/20 control (only S4-25 discriminates).
5. The spec header (lines 6–9) says `fromTextArea`/`toTextArea` are wrapped after boot; the actual
   hook is a pre-boot lazy constructor/`on`/`off` wrapper.
6. Record §4.8 says the no-off mutant is caught by "S4-20/24, 150 stale handlers" (line 610); the
   observed rows are S4-20/S4-22/S4-24 with 150/150/2.
7. The historical cycle-log P3-D coder entry (lines 431, 436) repeats the post-boot/toTextArea and
   S4-20/24 wording; the later remediation entry corrects the control but not these sentences.

**Impact.** Documentation only; no app behavior, persisted data or test result changes. It is the
same QA-P3D-06 nit and should be corrected before G3's documentation freeze so the binding record
does not claim a CodeMirror API that the shipped app does not call or a discriminator that the
control disproves.

**Recommendation (documentation-only).** Correct the six current references (handoff 588/639,
record 543–544/578–579/610, spec 6–9); the historical cycle-log entry may be left as history or
annotated. No application/test change is required for P3-D.

### Non-findings checked and cleared

- **Storage/schema/export/Bus/queue/run-all/P3-A guard:** no diff hit; P3-A/B/C/P2-A/P2-B suites
  green.
- **Persisted fields:** `toPersistedCell` unchanged; `isEditingMd`/`outputModel` were already
  transient; QA-S2-03 passes.
- **App test hooks:** none; all counters are Playwright init scripts.
- **Successful formatting:** no formatter hunk; P2-B S3-05/P2-A green.
- **Single runner frame/BroadcastChannel:** `ensureJsRunner` idempotent; BC constructed once; S4-23
  and the control agree.
- **Stale completion:** line 3245 still uses `innerHTML`; no preview frame can be present because
  run start disposed and `isLive()` gates stale writes; documented residual (QA-P3D-05).
- **Granular render:** not added; not required for the retention bound.
- **S4-21 placeholder-on-restore:** not asserted in S4-21 itself, but P2-A S2-05 covers it; S4-21
  asserts the frame counts.

---

## 11. Gate G3 status — NOT DECLARED

Gate G3 is **not declared** by this report. Clause-by-clause:

| G3 clause | Evidence status |
| --- | --- |
| Rapid run/re-run cannot misattribute outputs | **Supplied by P3-A**; 28/28 green; generation/identity guard unchanged. |
| Concurrent Python cannot misattribute outputs | **Supplied by P3-B**; 24/24 green; serialized queue/sink/inspector unchanged. |
| Tab switches and deletion cannot misattribute outputs | P3-A/B/C rows green; P3-D S4-23 exercises 50 tab switches and add/delete cycles. |
| Run-all deterministic failure/stop/cancel and truthful completion | **Supplied by P3-C**; 28/28 green. |
| 50 render cycles / retained detached listeners bounded | **P3-D contributes**: 24/24, control 4/20 (S4-25 only), stability 120/120; wrapper/handler/DOM/global-listener bounds. This is not heap/GC proof, and the explicit wrapper removal/ref nulling are not independently observable. |
| SQL scope, Python/JS timeouts, cooperative-vs-termination distinction | **Not implemented** (P3-E). |
| Static guards/documentation package | **Not implemented** (P3-F). |

P3-D supplies the 50-cycle retention/teardown evidence only. P3-E and P3-F remain; G3 stays open.

---

## 12. Residuals and explicit non-coverage

- Retention is measured by live wrapper/handler/DOM/global-listener counts; the harness itself
  retains tracked editors, so no heap snapshot/GC proof is claimed. Reference nulling is
  code-reviewed only; the wrapper-removal mutant survives because the container clear disconnects.
- Per-element CodeMirror listeners are not individually counted; they die with the detached wrapper.
- The stale-completion clear at line 3245 and the global-only listener counter remain (QA-P3D-05).
- The pre-existing 120 ms `switchToTab` settle remains; the P3-D spec has no fixed sleep.
- No granular/diff render; WebKit, real Pyodide/matplotlib and real sql.js remain outside the matrix.
- No mid-cell timeout/cancellation or SQL scope reset (P3-E); no static-guard package (P3-F).
- The failure/empty Markdown affordance is AUD-P3D-01; the stale wording is AUD-P3D-02.

---

## 13. Repository state

This review read-only apart from this report. The app blob is `408e1113…` before and after every
run; the temp control is `1ac6fd30…`/`8BDE086B…` before and after; `git status` showed only this
report as untracked before the commit. No app, test, handoff, record, cycle log, QA report, prior
report or fixture was modified. Nothing was pushed, merged, reset, cleaned, stashed or switched.
The only commit is this file:

```text
git add docs/audit/Notebook_Studio_Phase3D_Auditor_Decision.md
git commit -m 'Audit (independent): Phase 3 P3-D decision and G3 evidence status'
```

---

## Addendum (2026-12-03) — AUD-P3D-01/AUD-P3D-02 closure on `31d07ae` / `9be2e9c`

**Amended P3-D decision: APPROVE. AUD-P3D-01: CLOSED. AUD-P3D-02: CLOSED. Gate G3: NOT DECLARED.**

This addendum supersedes the original §1/§10 decision only for the two findings and the decision
word; the identity, diff-scope, teardown and retention analysis above remains the P3-D evidence.

### A1. Reviewed chain and identity

Chain since the original decision: `343d04c` (original auditor decision) → `7bbcf12` (first Markdown
gate: rendered block only) → `68d0841` (P3-E implementation, outside this decision) → `31d07ae`
(empty-source gate + docs) → `6a0cd87` (QA final closure) → HEAD `9be2e9c` (record mutant-row wording).

Final application under this addendum: `scripts/notebook-studio.html`, git blob
**`511778be5308db66320b0b2dc98784a6daf71412`**, SHA-256
**`1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`**, **210,242** bytes,
**5,270** CRLF pairs, **5,271** lines — independently re-derived before and after the runs. The
working tree is clean and `31d07ae..HEAD` changes only the QA report and record (no app/test change).

The P3-D delta is pinned by `git diff 3416c4c..31d07ae -- scripts/notebook-studio.html`: **5
insertions / 4 deletions**, exactly the Markdown gate. `43b84e3a` is the auditor-reviewed
first-remediation build (rendered-block gate only); the final app adds the non-empty-source
condition. Relative to `43b84e3a` the final app also contains the separately-reviewed P3-E
runtime-limit hunks (Pyodide/JS timeouts, SQL row cap/reset); those are outside this P3-D decision.
The final gate is:

```js
const hasMarkdownOutput = cell.outputModel && Array.isArray(cell.outputModel.blocks) &&
  cell.outputModel.blocks.some(function(block) { return block && block.type === 'markdown'; });
const hasMarkdownSource = String(cell.content || '').trim().length > 0;
if (cell.language === 'markdown' && hasMarkdownOutput && hasMarkdownSource && cell.isEditingMd !== true) { ... }
```

The test additions are S4-25b (failed Markdown keeps the editor) and S4-25c (empty Markdown keeps
the editor); S4-25 remains the non-empty success lock. Both use real run/rerender UI operations and
`trackErrors(...).expectNone()`; no `.skip`/`.only`/fixed sleep was added.

### A2. Independent evidence

Sequential background runs, first attempt, no concurrent browser suite, `--workers=4`:

| Check | Result |
| --- | --- |
| P3-D matrix (8 rows × 2 origins × 2 browsers) | **32/32 passed** (1.3 m): 16 Chromium, 16 Firefox; 16 `file`, 16 HTTP; 8 per combination |
| S4-25 non-empty success | **4/4** — hidden after run and rerender; dblclick shows; rerun hides |
| S4-25b failed Markdown | **4/4** — `[!]`, no rendered view, editor visible before and after rerender |
| S4-25c empty Markdown | **4/4** — empty rendered view present, editor visible before and after rerender |
| Negative control, byte-exact P3-C app (blob `1ac6fd30…`) | **4 failed / 28 passed** (1.5 m): **S4-25 only**, all four combinations; S4-25b/25c are pre-green because P3-C never hides |
| No-source-gate mutant (`hasMarkdownSource = true`, blob `63a8f7b9…`, one hunk) | **4 failed / 28 passed** (1.4 m): **S4-25c only**, all four combinations; S4-25/25b pass |
| Full committed matrix | **514/514 passed** (7.9 m): 257 Chromium, 257 Firefox |
| `npx playwright test --list` | **514 tests in 11 files** |
| Inline syntax (`node tests/check-inline-syntax.mjs`) | **OK (167,058 chars)** |
| Spec/helpers parse and `git diff --check` | **OK / exit 0** |

The full-matrix run was quiet (no other suite) and passed **514/514**; the earlier QA 512/514 attempt is therefore an environment/concurrency artifact, not a P3-D failure.

**Empty-source and failure probe** (final app, Chromium `file://`, synthetic storage):

| Scenario | Before rerender | After structural rerender |
| --- | --- | --- |
| Empty Markdown run | editor `block`, 1 empty view, prompt `[1]` | **editor `block`, 1 empty view** |
| Failed Markdown (DOMPurify removed) | editor `block`, 0 views, `[!]`, withheld + raw | **editor `block`, 0 views**; CodeMirror visible |
| Non-empty `# Hi` success | editor hidden, 1 view | **hidden, 1 view**; dblclick shows, edit survives, rerun hides |
| HTML preview run → clear | 1 frame, srcdoc 916 chars | 0 frames, prompt `[ ]` |

No page/console errors. The candidate no longer has the original no-affordance state.

### A3. AUD-P3D-01 — CLOSED

The gate now requires both a rendered `markdown` block and non-empty source:

- **Failure path:** `executeMarkdown` stores only error/raw blocks, so `hasMarkdownOutput` is false;
  the editor stays visible (S4-25b 4/4, probe).
- **Empty-source path:** the markdown block is present but `hasMarkdownSource` is false; the editor
  stays visible with the empty view (S4-25c 4/4, probe).
- **Success path:** non-empty source plus a markdown block still hides the editor; S4-25 4/4 and the
  success probe are unchanged.
- **Non-vacuity:** the no-source-gate mutant is caught by S4-25c 4/4; the earlier over-broad
  `outputModel` mutant was caught by S4-25b 4/4 (QA). No source gate can be removed without a red
  row.

The original empty-source residual noted in the first amendment is therefore resolved, not
deferred. The remaining reference-nulling/wrapper-removal limits are unchanged and do not affect
this finding.

### A4. AUD-P3D-02 — CLOSED

The substantive stale references are corrected:

1. Handoff §15.1 G3-21 no longer requires `toTextArea`; it states the usable disposal (handler off,
   wrapper removal, refs nulled) and notes CodeMirror 5 has no usable `toTextArea` for div editors.
2. Handoff §15.3 S4-20 says instrumentation is installed **before page scripts** (line 639).
3. Record §4.5 says the CodeMirror hook is **pre-boot** (lines 543–544).
4. Record §4.7 now calls S4-20/21/22/23/24 bounds/locks and S4-25 the observable discriminator
   (lines 579–581).
5. The spec header (lines 6–9) says the hook wraps CodeMirror on first read and tracks `on/off`,
   not `fromTextArea`/`toTextArea` after boot.
6. Record §4.8's mutant rows are **S4-20/S4-22/S4-24 with 150/150/2** (line 603), and the last
   stale post-remediation sentence at line 616 is corrected by `9be2e9c`.
7. Handoff §16.3 names the P3-E control blob `43b84e3a…` and the timeout-log wording is corrected.

The historical cycle-log P3-D entry still contains the pre-remediation wording but is explicitly
superseded by the later entry; it is history, not current evidence. No app/test change is required.
The one broad phrase "init scripts / post-boot wrappers" in handoff §15.3 is not a false claim about
the hook timing (the hook is installed by an init script and wraps the API after it appears), so it
does not keep the finding open.

### A5. QA and prior findings

QA-P3D-01..05 remain independently closed (no-off mutant 150/150/2; control 4/20; wrapper-removal
survivor documented). QA addendum 3 remains PASS; QA-P3D-06 is the AUD-P3D-02 documentation nit and
is now closed by the corrections above. The earlier QA run that saw 512/514 was limited to two
Firefox P3-E `S4-27` boot-selector timeouts while suites ran concurrently; the P3-D rows stayed
32/32, and this addendum's quiet full run is reported above.

### A6. Gate G3 status — NOT DECLARED

P3-D supplies the 50-cycle retention/teardown evidence, the final failure/empty Markdown affordance
and the 32/32 matrix. Gate G3 is still **not declared**: P3-E (SQL scope/timeouts and Python/JS
timeouts) is implemented and QA-reviewed at this HEAD but is outside this P3-D decision, and P3-F
(static guards/documentation package) remains. Retention is still bounded
DOM/wrapper/handler/global-listener accounting, not heap/GC proof. This addendum neither declares
nor closes G3.

### A7. Repository state

Only this audit file is amended. The app blob `511778be…` is unchanged before and after the runs;
the temp controls/mutants are outside the repository. Nothing was pushed, merged, reset, cleaned,
stashed or switched.

```text
git add docs/audit/Notebook_Studio_Phase3D_Auditor_Decision.md
git commit -m 'Audit (independent, amendment): Phase 3 P3-D AUD-P3D-01/02 closed'
```
