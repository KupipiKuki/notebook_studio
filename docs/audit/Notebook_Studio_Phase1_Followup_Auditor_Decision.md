# Notebook Studio — Phase 1 follow-up batch: independent auditor decision

Reviewer role: **independent auditor (AUD-2)**. I did not write the app, tests, fixtures, workflow,
implementation record or QA report, and I did not rely on their verdicts; every number below was
produced by me on this machine. This is a **follow-up-batch decision**, not a re-run of gate G1
(Phase 1 was G1-approved on `c5554e2` at `54f6c1f`, per `Notebook_Studio_Phase1_Auditor_Decision_AUD1.md` §7).

Date: December 2, 2026. Repository `C:\Git\notebook_studio`, branch `wp/phase1`.
Candidate: `HEAD = caefcf6` (QA-report commit); app/test candidate `5af9536`; app blob expected
`6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8`. Prior closed state `54f6c1f` (app blob `f0dae468…`).
Pinned baseline `8321e8c`. Binding spec: `docs/remediation/Notebook_Studio_Phase1_Followup_Handoff.md`
(including its dated §2 correction). Inputs reviewed: the full diff `54f6c1f..HEAD` (app, tests,
workflow, docs), record §9–§11 + §15 (all subsections), QA report §1–§12 (including the disclosed
original miss), AUD1 §6.

## 1. Verdict

**DECISION: APPROVE**

No gate-blocking issue was found. Every F1–F6 requirement of the handoff is implemented and covered;
every identity figure, test total and per-commit scope claim in the record §15 and the QA report
reproduced exactly against my own measurements; the negative controls and my own 68-execution probe
suite behave as documented, including the durability remediation (I5-1) and the RF-1 stale-orphan
branch. Residual findings are low/informational; blocked items remain classified blocked (not passed).

| Area | Verdict |
| --- | --- |
| 1. Identity, tree state, per-commit scope, pinned artifacts | **PASS** (all reproduced) |
| 2. Full evidence rerun (V1–V7 + stability) | **PASS** (232 / 2 / 234 / 220 / syntax / clean / blob) |
| 3. Code review F1–F6 vs handoff | **PASS** (two informational notes, OBS-A1/A2 §4.1) |
| 4. Test integrity / anti-tautology / negative controls | **PASS** (N1-38 disclosed regression-only, confirmed by my control C3) |
| 5. Independent adversarial probes | **PASS** 68/68 |
| 6. Evidence accuracy (record §15, QA §12, handoff correction) | **PASS** (all numbers matched; prior REJECT reason explicitly re-checked) |
| 7. Scope confinement | **PASS** |
| Blocked (unchanged) | CI never executed; WebKit supplementary/not re-run; real OS pickers; Pyodide/SQL; CDN/offline |

## 2. Identity and state — independently measured

```
git status --short                     → empty (clean tree)
git branch --show-current              → wp/phase1        (git branch -vv: NO upstream — nothing pushed)
git rev-parse HEAD                     → caefcf63671c20fc8fe9b5d040733c217deab0e6
git rev-parse HEAD:scripts/notebook-studio.html        → 6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8  ✓ expected
git rev-parse 54f6c1f:scripts/notebook-studio.html     → f0dae4680f4706fa756a49918dbd411053728418  ✓ prior closed state
git hash-object scripts/notebook-studio.html           → 6ab704b9…  (chain: worktree = HEAD blob)
git reflog (non-commit entries)        → none;  git stash list → empty
```

Application identity of the working file, recomputed byte-by-byte (PowerShell `Get-FileHash`,
byte-level LF→CRLF normalization) — compared with record §15.7/§15.8 and QA §12.4:

| Quantity | Record §15.7 / QA §12.4 | Measured by me | Match |
| --- | --- | --- | --- |
| Git blob | `6ab704b9ce902d53bd98d4c8d2c69b4fc31d80c8` | same | yes |
| Raw (CRLF) bytes | 152,737 | 152,737 | yes |
| Raw (CRLF) SHA-256 | `55a212aa6eb525d0527a9d745e09b39e3e71b1525bbf4000dcbf878eba28fa55` | same | yes |
| CRLF lines | 3,977 (3,976 terminators, 0 lone LF, 0 lone CR) | 3,977 / 3,976 / 0 / 0 | yes |
| LF-normalized bytes | 148,761 | 148,761 (= `git cat-file -s` of the blob) | yes |
| LF-normalized SHA-256 | `32394a7e14c9b4ef7784735cb08986dd4fc14de2a76b9194d4198ea6a9045573` | same | yes |
| Inline script 1 | 110,461 chars | `node tests/check-inline-syntax.mjs` → `OK (110461 chars)` | yes |

Per-commit scope (`git show --numstat`), each verified:
`472b58c` app+tests+workflow only; `67acdbb` docs only (record §15, cycle log, handoff added);
`83a9e7f` QA report only (+480/0); `e147f4d` docs only (record 70+/4−, handoff +10/0, cycle log +7/0);
`8e51a3e` app 24+/7− and persistence spec 24+/3− only; `dbbb8c1` spec 50+/0− only; `5af9536` docs only;
`caefcf6` QA report only (+320/0). The QA/record/decision-style commits changed **no** app or test
bytes. The I5-1 app hunk is a single `@@ -2186,25 +2186,42 @@` region — confined to
`clearPreservedRecoveryBackup()` and its doc comment, as claimed.

Untouched (blob-equal `54f6c1f` vs `HEAD`): pinned plan `9941b6ba…`; rollback fixture
`tests/fixtures/rollback-baseline.html` `d0dddc013c760e3047907d3c7948cede9be85a5a` (= the `8321e8c`
app blob); `package.json` `a24d145e…`; `package-lock.json` `f6a41410…` (no new dependency);
`tests/helpers.js` `e99a8969…`; `playwright.config.js` `68f0a897…`; `tests/phase1-rollback.spec.js`
`80743979…`; every prior audit doc including `Notebook_Studio_Phase1_Auditor_Decision_AUD1.md`
`b350f177…`. The only `docs/audit/` change in the range is the new follow-up QA report. Nothing was
pushed or merged (`wp/phase1` has no upstream; reflog contains only `commit:` entries).

## 3. Full evidence rerun — my commands, my results

All from `C:\Git\notebook_studio` on the clean candidate tree (report artifacts `test-results/`,
`playwright-report/` are gitignored; the tree stayed clean).

| # | Command | My result | Record §15 / QA claim | Match |
| --- | --- | --- | --- | --- |
| V1 | `npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox` | **232 passed (3.6m)**, 0 failed/skipped/flaky | 232 (record §15.8, QA T1) | yes |
| V2 | `… test tests/phase1-rollback.spec.js --project=chromium --project=firefox` | **2 passed (10.4s)** | 2 (record §15.8, QA T2) | yes |
| V3 | `… test --list` | **Total: 234 tests in 3 files**; per file: persistence 180 / import 52 / rollback 2 | 234, same arithmetic (record §15.8, QA T3) | yes |
| V4 | `… test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --grep "N1-31\|N1-32\|N1-33\|N1-34\|N1-35\|N1-36\|N1-37\|N1-38\|N1-39\|N1-40" --repeat-each=5` (broader than the record's rows) | **220 passed (4.2m)** — 11 rows × 2 origins × 2 browsers × 5 | record §15.8 ran N1-37\|N1-40 (40); QA T4 ran N1-36\|N1-37\|N1-40 (60) | superset green |
| V5 | `node tests/check-inline-syntax.mjs` | `inline script 1: OK (110461 chars)` | same | yes |
| V6 | `git status --short` | empty | clean | yes |
| V7 | `git hash-object scripts/notebook-studio.html` | `6ab704b9…` | same | yes |

**ENV-1 (QA-reported `file://` goto timeouts at default workers under `--repeat-each=5`).**
I ran V1 and the 220-execution V4 at the **default** worker count (10) and observed **zero** failures
and zero goto timeouts; the QA-claimed sensitivity therefore did not reproduce on my pass (it is
intermittent machine-contention behavior, not app/test state — consistent with their characterization;
no assertion ever failed in their runs either). I used `--workers=4` only for the out-of-tree control
and probe runs to keep them quiet. I saw no case where an environmental timeout could be mistaken for
a pass or a failure in any run I produced: every control failure I logged is an assertion diff (or
the behaviorally-expected `waitForEvent('download')` timeout of N1-36 on the old app — see §5.2).

Pre-existing protected rows re-verified green inside V1, byte-unchanged (§4.2): N1-01…N1-18,
N1-19…N1-26b, N1-27/28/29a/29b, N1-30, FAIL-1×5, FAIL-4×2, FAIL-5, FAIL-9×2, the three AUD-1 rows.

## 4. Code review against the binding handoff

### 4.1 F1 — per-notebook unsaved-to-file tracking (handoff §1)

Verified line-by-line on the working file (`scripts/notebook-studio.html` @ HEAD) plus my probes:

- `const unsavedNotebookIds = new Set()` beside the state vars (`:1685`); `recordChange()` marks
  `activeNotebookId` in addition to `stateDirty` (`:1766`). `recordChange()` is called from exactly
  **8** mutation sites, same 8 as `54f6c1f` (count verified against the old blob) — all genuine model
  mutations, and the incoming-transfer site acts on the **active** notebook (`:3745-3749`), so the
  flag cannot mis-attribute. No read-only path calls it.
- Payload gains top-level additive `unsavedNotebookIds` (`:1823-1825`); `schemaVersion` stays
  `SCHEMA_VERSION = 1` (`:1655`); persisted cell shape still `{id,type,language,content,executionCount}`
  — **no output persistence** (`:1830-1838`).
- `restoreUnsavedNotebookIds()` (`:2031-2039`): array-gate, `typeof id === 'string'` and
  exists-in-loaded-notebooks filters; called for **both** clean and repair loads after
  notebooks/activeId are assigned (`:2079`, before the repair branch); every recovery-mode path
  returns through `loadFreshWorkspace()` (`:2049/2057/2064/2071`), which clears the set (`:2022`) —
  recovery mode never carries flags. Probe-measured (A1/A2a/A2b/A2c, A7).
- `closeNotebook()` prompts on `unsavedNotebookIds.has(id)` (`:2308`) — `isActive && stateDirty`
  removed; message contains `unsaved changes`, `not saved to a file`, `removes the notebook from
  the workspace`, `browser storage` (`:2309`) — all truthful (verified word-for-word in my A3 probe).
  Cancel writes nothing; accept deletes the id **before** `saveState()` (`:2319` before `:2323`).
- Clears only at the 8 handoff-prescribed delivered-`.nb` sites (grep-verified full set:
  `:3558, 3587, 3596, 3610, 3622, 3640, 3655, 3674`), each guarded by `editSerial === serialAtSnapshot`
  except the no-native synchronous path (always clears, then persists — probe A5 showed the clear is
  durable **across reload**, beyond the committed row). `exportHtml`/`exportIpynb`/`exportMarkdown`
  and the `exportJson` handler contain no delete (probe A4: all four exports keep the flag and the
  close still prompts).
- `stateDirty`, `scheduleAutosave()`, `flushAutosave()`, `setSaveStatus()` are outside the diff
  (byte-identical to `54f6c1f`); storage keys unchanged (`:1653-1656`; probe A15 shows no new `np_*`
  key; N1-30's key assertion unchanged and green).

**Semantic-change judgment (binding N1-17):** N1-17 requires an **unedited** inactive close to stay
silent — under the new semantics an unedited notebook is never in the set, so the row passes unchanged
(byte-identical, green inside my V1). The new rule is one clean invariant: *a close prompts exactly
when that notebook has session edits never delivered to a `.nb` file — active or inactive, before or
after autosave/reload — until a delivered notebook save clears the flag.* That is consistent,
predictable and user-approved; the status line may say `Saved to browser` while the prompt says
`unsaved changes`, and the prompt wording explicitly bridges the difference ("not saved to a file").
Documented in record §10/§11(supersession note, history kept)/§15.2.

Audit observations (new in this review, both informational, no action required):
- **OBS-A1**: the handoff §1.6 clear site inside `downloadNotebookBackup()` (`:3558`) is in a function
  that has **no callers** — already true at `54f6c1f` (single occurrence in the old blob; the batch
  removed no call site). The live `.nb`-download semantics rest on `saveNotebookNativeOrFallback()`'s
  paths, which are complete. The dead clear is harmless; flagging for Phase 2 cleanup.
- **OBS-A2**: the `exportJson` menu item (`:3055-3061`) produces a restorable notebook JSON file yet
  does not clear the flag. The handoff's binding clear-site enumeration (§1.6) does not list it, so
  this is spec-compliant; direction is conservative (a spurious prompt at worst). Worth an explicit
  wording decision in Phase 2.

### 4.2 F2 — repaired-envelope download / clear (handoff §2 incl. dated §2 correction)

- `readPreservedRecoveryEnvelope()` (`:2160-2175`) type-validates `type`/`raw`/`capturedAt`/`reason`;
  garbage counts as absent (not silently deleted) — matches the handoff and my A2-style seeds.
- Download delivers the exact stored `raw` bytes under
  `notebook-studio-storage-recovery-<stamp>.json` (probe A9: byte-exact, no `:` in name).
- Clear is now the **overwritten-contract overwrite path** (`:2189-2225`): defensive
  `!envelope || recoveryInfo` guard; confirm text states the overwrite and raw discard; `saveState()`
  FIRST and envelope removed only on success; save failure → envelope kept + honest
  `Could not overwrite browser storage — preserved backup kept` (probe A10, and committed N1-40,
  green in my V1); `removeItem` in try/catch → honest partial success, commands kept (probe A11);
  full success → commands removed from `COMMANDS` via `recoveryCommandRefs` (probe A8 and committed
  N1-37: commands gone and **stay gone across reload** — the durability defect of `67acdbb` is
  verifiably fixed; my C2 control proves both rows fail on the defective intermediate commit).
- `registerRecoveryCommands()` three-way registration and post-clear/post-discard removal
  (`:3911-3948`, `:2145`) implemented as specified; discard (`discardRecoveryAndStartFresh`) also
  removes the commands.

**RF-1 (`removeItem`-throws stale-orphan case) — judgement: acceptable.** I reproduced the branch
directly (probe A11, both browsers/origins): payload is overwritten, envelope remains as an inert
orphan holding the identical raw, toast and log are honest, palette offers both commands (retry),
reload does not re-repair (error count 0) and the commands are re-offered because a *valid* envelope
exists — exactly as QA characterized. No data loss, no misleading state, user-visible retry path;
the only bad case is a permanent storage denial for that one key, and even then the UI never lies.
Low severity, documented in code comment and record §15.7. Not a blocker.

### 4.3 F3 — recovery-mode import toast (handoff §3)

`:3392-3404` — three-way branch exactly as specified (`persisted` / `recoveryInfo` →
`storage not written (recovery mode)` / otherwise the original `browser save failed` wording). No
false browser-save-failure claim; the recovery payload/raw stay intact (committed N1-39 green in my
V1; recovery-mode write-never behavior also probe-measured in A7).

### 4.4 F4 — sync-throw honest failure in `saveState()` (handoff §4)

`:1806-1814` — own try/catch around `syncActiveEditorsToModel()`; on throw: `stateDirty = true`,
dirty status, `logError` + toast `Editor contents could not be read — nothing was saved` (claims
neither success nor a save failure), `return false` before any `setItem`. The catch sits **before**
the `recoveryInfo` guard, so recovery mode still never writes (also probe A12). All 17 direct call
sites remain unwrapped and propagate — probe A13 measured: exactly one uncaught `pageerror`, close
aborted **before** the confirm, notebook kept, nothing written. Comments at `:1800-1805` and
`:2298-2303` state the policy. No pageerror in the wrapped path (N1-35 + my A12, `mon.expectNone`).

### 4.5 F5 — close during a pending native write (handoff §5)

`:3630-3636` — handle bound and name applied only if `notebooks.find(notebookId)` still exists,
else `fileHandles.delete(notebookId)`; verbatim per the handoff; snapshot/toast/persist untouched.
**Coverage judgement: adequate for this batch.** I independently confirmed QA §8.2: with the single
F1 assertion at `tests/phase1-persistence.spec.js:1298` removed (my out-of-tree control C3), N1-38
passes **4/4 on the old `54f6c1f` app** — the row is regression coverage, not an F5 discriminator.
A discriminating black-box row is impossible without exporting `fileHandles` (forbidden: closed IIFE,
handoff §0), and the old defect has no UI-observable symptom (handle retained for a removed id).
The row does execute the new `else` branch. F5 therefore rests on (a) verbatim-spec code review and
(b) the exercised regression row — sufficient under the batch constraints; **carried as residual
risk to the Phase 2 native-I/O work**, where a deterministic id-reuse scenario should be added.
N1-38's committed statement ("regression coverage, not a defect reproducer") is accurate.

### 4.6 F6 — CI

`.github/workflows/playwright.yml` (blob `b492061→7bee246`): the rollback spec is **in the run
command** (`run: npx playwright test … tests/phase1-rollback.spec.js`); the deliberate matrix comment
is present (lines above the `run:`); the workflow diff is exactly 4+/1− with the single deletion the
old `run:` line — triggers (`on:` push/PR), Node setup, `npm ci`, the browser install list
(`chromium firefox`) and the artifact upload are untouched. **CI itself remains unexecuted** — I
cannot run GitHub Actions from here. Classification: **BLOCKED / UNVERIFIED (static review only),
not passed**, consistently stated in record §9 and QA §10.

## 5. Test integrity, anti-tautology and negative controls

### 5.1 Diff review (`git diff 54f6c1f..HEAD -- tests/`)

- Cumulative numstat **395 insertions / 0 deletions** (import 35/0, persistence 360/0) — purely
  additive against the prior closed state; no existing assertion weakened, skipped, deleted, relaxed
  or reordered. N1-15/16/17 and all three AUD-1 rows do not appear anywhere in the diff (not even as
  context). helpers/config/rollback spec/import spec byte-identical at `5af9536` (blobs §2).
- The remediation's 83a9e7f..HEAD test delta removes **exactly 3 lines**, all inside N1-37: its old
  title, its stale comment, and `expect(await h.readStorage(page,'np_notebook_state')).toBe(payload)`
  — the assertion encoding the defective (key-only) contract. The replacement row keeps every other
  old assertion and adds the confirm-wording, overwrite-content, command-removal, **reload durability**
  (envelope not re-created, no repair log, content intact) assertions — strictly stronger. N1-36 is
  byte-identical; N1-40 adds a new row (50 lines, 0 deletions).
- Modifier scan over all of `tests/`: no `.skip` / `.only` / `.fixme` / `.todo` / `test.fail`;
  `forbidOnly` is `!!process.env.CI`. New `window.*` in the app diff: exactly two `window.confirm`
  calls — no test hooks; IIFE closed (`})();` at `:3974`).
- The new rows assert real observable state (dialogs, tab model, storage bytes, download bytes,
  status text, palette items) — no tautologies; doubles used are only the pre-existing labeled ones
  (`installNoPicker`, `installSaveDouble`/hold/release, `installOpenDouble`, `installQuotaDouble`).

### 5.2 My negative controls (out-of-tree; no checkout/reset/worktree; repo untouched)

Control trees in `%TEMP%\opencode` (each: HEAD specs + `helpers.js` + fixtures + config + `package.json`
+ `node_modules` junction). App copies were written byte-exactly: I converted the extracted blobs to
the repo's CRLF working form and confirmed `git hash-object` reproduces `f0dae468…` (`54f6c1f`) and
`950098db…` (`67acdbb`) respectively.

| Control | Command (workers=4) | My result | Verdict |
| --- | --- | --- | --- |
| C1 — old app `54f6c1f` + new specs | `--grep "N1-31…N1-40"` (11 rows × 2 origins × 2 browsers) | **44 failed / 0 passed** | all 10 new rows + N1-40 are genuine behavioral reproducers against the closed state |
| C2 — defective `67acdbb` app + new specs | `--grep "N1-37\|N1-40"` | **8 failed / 0 passed** | the rows discriminate the I5-1 remediation itself (matching QA §12.6) |
| C3 — `54f6c1f` app + spec with **only** N1-38's F1 assertion (`:1298`) removed | `--grep "N1-38"` | **4 passed (15.0s)** | confirms the disclosed gap: N1-38 is F5-regression-only; every F5-specific assertion passes on the old code |

Failure-reason audit of C1 (full log captured): each failure is an assertion diff — missing prompt
(`dialogs.length 0`), `unsavedNotebookIds` `undefined`, old toast wording (`browser save failed`),
the F4 honest-failure strings absent — or the N1-36 `waitForEvent('download')` 15 s timeout caused
by the command not existing on the old app (behavioral, as QA documented). **No** control failure was
a `page.goto`/environment timeout.

Rows that pass on the old code (disclosed, matching the reports): only the F5-portion of N1-38 (C3),
exactly as QA §8.2 and record §15 state. Every other new row discriminates.

## 6. Independent adversarial probes (mine, out-of-tree; `%TEMP%\opencode\aud-probes`)

Own copy of the candidate app (hash-object `6ab704b9…` — byte-identical to HEAD), repo `helpers.js`,
own spec `aud-probes.spec.js`, own junction to the repo `node_modules`; **no repo file was created or
modified** (the only files written outside the temp dir are the two gitignored test-report dirs the
in-repo runs regenerate).

Chromium: **34 passed**; Firefox: **34 passed** → **68/68** (17 scenarios × 2 origins × 2 browsers),
zero unexpected pageerrors (`mon.expectNone()` in every probe that requires it). Two initial probe
failures in my own harness (a stale tab index after a silent close; clicking toolbar Save expecting a
picker when plain Save without a bound handle legitimately goes straight to the download path) were
defects in **my** spec, not the app — fixed and re-run green; recorded here for transparency.

| Probe | Scenario | Result | Type |
| --- | --- | --- | --- |
| A1 | legacy payload (no field): unedited close silent; field materialises `[]` | PASS | probe-measured |
| A2a/b | `unsavedNotebookIds` = string; = `[42,null,{id},['nbB'],'ghost']` → ignored, closes silent, no pageerror | PASS | probe-measured |
| A2c | `['nbB','ghost-id']` → real id forces the inactive-close prompt (`beta.nb`), ghost ignored | PASS | probe-measured |
| A3 | edit → autosave → **reload** → close still prompts; wording contains `unsaved changes` / `not saved to a file` / `removes the notebook from the workspace` / `browser storage` | PASS | probe-measured |
| A4 | edit → HTML/MD/ipynb/**JSON** exports (real dropdown, real downloads) → flag persists (`['nbA']`), close still prompts | PASS | probe-measured |
| A5 | edit → toolbar Save (no-picker → synchronous download) → close silent now **and after reload**; persisted flag set `[]` | PASS | probe-measured (durable-clear assertion beyond the committed rows) |
| A6 | edited inactive → prompts once (dismiss keeps both); unedited inactive → silent | PASS | probe-measured |
| A7 | recovery mode: edit + autosave + reload → `np_notebook_state` byte-identical corrupt raw (never written); envelope intact `parse_error` | PASS | probe-measured |
| A8 | repaired clear durable: overwrite + key removed; reload → not re-created, error count 0, commands absent | PASS | probe-measured |
| A9 | preserved-backup download byte-exact, filename shape | PASS | probe-measured |
| A10 | save-denied branch: envelope + raw kept, payload byte-identical, honest toast, retry offered | PASS | probe-measured |
| A11 | **`removeItem`-throws branch (RF-1):** workspace overwritten, orphan envelope keeps the raw, honest partial-success toast, commands offered, reload: no re-repair, retry still offered | PASS | probe-measured |
| A12 | sync-throw in autosave: nothing written, status `Unsaved changes`, honest toast, error log > 0, flag survives → close still prompts | PASS | probe-measured |
| A13 | direct call site propagates: 1 `pageerror`, close aborted before confirm, nothing removed/written | PASS | probe-measured |
| A14 | newer edit during pending native write: toast `newer edits remain in browser only`, flag kept, close still prompts | PASS | probe-measured |
| A15 | no new storage key after edit+autosave+exports (key set ⊆ pre-existing) | PASS | probe-measured |

Code-reasoned only (not observable through the UI, stated as such): the F5 `fileHandles` leak/no-leak
mechanics (§4.5), `recordChange()` mis-attribution analysis (§4.1 — the 8-site call inventory and
active-notebook-only editor bindings were verified by reading both blobs), and the autosave
one-shot-debounce bound on F4 toast repetition.

## 7. Evidence accuracy (explicit prior-REJECT check)

Every quantitative claim I could reach reproduced exactly: the identity table (§2 above), per-file
test counts (180/52/2 = 234), V1/V2/V4/V5 totals (§3), per-commit numstats including record 112/4,
handoff +10/0, cycle-log +12/0, QA +480 then +320 (§2), the 3 removed test lines (§5.1), the negative
control totals (§5.2 — 44, 8, and the QA-reported 4-passes-on-old-app for N1-38-minus-F1-assertion),
and the QA §12.1/§12.3 before/after defect behavior (my A8/A10/A11 agree with the D1/F1/F2 probe
descriptions, including the old code destroying the only raw copy in the state-denied branch —
N1-40's discriminating basis). The statement that **N1-38 is regression-only** is accurate (my C3).
The QA report's disclosure of its original §4.2/P8 miss and the supersession structure (§12 governs)
are honest and internally consistent. The handoff's dated §2 correction matches the implemented code
word-for-word (save-first, envelope-on-failure, honest partial success, download-first warning).
No discrepancy found between any claim and the code/my measurements.

## 8. Scope confinement

`git diff --name-status 54f6c1f..HEAD` = workflow, 3 remediation docs, 1 new audit doc, app, 2 specs —
nothing else. No sanitizer, iframe, execution-engine, Studio-Bus-protocol or output-persistence change
(these strings appear nowhere in the app diff; `recordChange()` call-site count unchanged at 8 on both
sides; no new `localStorage.setItem` key; `transfer`/`runCell`/engine code outside the diff). No new
dependency (`package.json`/`package-lock.json` blob-identical). Single-file HTML preserved (no new
`<script src>`/`<link>`/asset; inline script 1 compiles, 110,461 chars). Nothing pushed or merged (§2).

## 9. Residual findings and blocked items (none gate-blocking)

| # | Item | Severity | Status |
| --- | --- | --- | --- |
| RF-1 | `removeItem`-throws → stale orphan envelope (never re-created, never removed while the denial persists; inert, raw downloadable, retry offered) | low | accepted; probe-measured (§6 A11); documented in code + record §15.7 |
| RF-2 | Binding handoff §2 amended by the coder (dated correction appended, original kept) — deviation from the first batch's "handoff unmodified" convention | low/process | accepted: transparent, dated, mirrored in record §15.7 + cycle log; QA disclosed |
| RF-3 | N1-40's `errorCount>0` is also satisfied by the load-time repair log (that single assertion not by itself save-failure-specific) | informational | accepted; row still fails 8/8 on `67acdbb` (my C2) |
| RF-4 | QA §4.2/P8 describe pre-remediation behavior, superseded by §12 | informational | accepted (original text kept for record) |
| OBS-1 | Download-fallback branches clear the flag in memory without an extra `saveState()` → possible spurious prompt after reload until the next save (over-prompting direction) | minor | accepted; documented record §15.1 |
| OBS-2 | Imported notebook reusing a flagged id inherits the flag (worst case: one spurious prompt) | minor | accepted; explicitly allowed by handoff §1.7 |
| OBS-3 | F4 catch precedes the recovery guard → recovery mode shows the honest F4 toast instead of silence on a throwing read | minor | accepted; no storage write either way (probe A12) |
| §8.2 | N1-38 cannot discriminate F5 (handle leak not UI-observable) | coverage gap | accepted for this batch (§4.5); **carry to Phase 2 native-I/O** |
| OBS-A1 | Handoff-mandated clear in `downloadNotebookBackup()` sits in a function with no callers (already dead at `54f6c1f`) | informational | live semantics covered by `saveNotebookNativeOrFallback()` paths; flag for Phase 2 cleanup |
| OBS-A2 | `exportJson` (restorable) does not clear the flag | informational | spec-compliant (not in handoff §1.6), conservative direction; revisit wording in Phase 2 |
| ENV-1 | QA-reported intermittent `file://` goto timeouts at default workers under `--repeat-each=5` | environment | not reproduced in my default-worker 232- and 220-execution runs (both green); treated as environmental noise, never as an app signal |
| BLOCKED | CI run on GitHub Actions (static review only, never executed) | — | **BLOCKED / unverified — not passed** |
| BLOCKED | WebKit (installed, supplementary, outside the committed matrix; not re-run on this batch) | — | BLOCKED |
| BLOCKED | Real OS File System Access pickers (labeled API-boundary doubles only) | — | BLOCKED |
| BLOCKED | Pyodide/SQL engines, CDN/offline behavior | — | BLOCKED (unchanged, out of scope) |

## 10. Conclusion

F1–F6 are implemented exactly as the binding handoff (with its dated §2 correction) specifies and are
covered by real-UI rows; all 234 committed tests pass on the candidate (232 + 2 rollback), including
every pre-existing row with N1-15/16/17 and AUD-1 byte-unchanged; the stability run over the whole new
batch (N1-31…N1-40 × 5 repeats, 220 executions) is green at default worker count; 9 of 10 original new
rows plus N1-37/N1-40 fail behaviorally on the exact prior revision (and N1-37/N1-40 also on the
defective intermediate `67acdbb`), with the single disclosed non-discriminating row (N1-38) honestly
labelled and adequate-by-code-review; my 68 independent probes plus 3 out-of-tree controls reproduce
every recorded number; identity, scope and history hygiene are exact; the evidence record contains no
inaccuracy I could find; nothing was pushed or merged.

**DECISION: APPROVE**

The follow-up batch is accepted on this evidence. Phase 2 must carry forward: the §8.2 F5-discrimination
gap (native-I/O work item), OBS-A1/A2 cleanups, and the blocked items in §9 (CI execution is the first
of them — the workflow change is unverified until a run exists).

*Independent auditor (AUD-2), December 2, 2026. Only this document was created by this review pass; no
application, test, workflow, record or QA file was modified. Commands and totals above were produced on
this machine against `wp/phase1` @ `caefcf6` with the repo's own Playwright 1.65.1.*
