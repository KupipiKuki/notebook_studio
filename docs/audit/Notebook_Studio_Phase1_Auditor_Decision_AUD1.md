# Notebook Studio — Phase 1 auditor decision (Gate G1, AUD-1 re-review)

Prepared December 2, 2026.
Auditor role: **independent G1 decision-maker**, re-review of the AUD-1 remediation (iteration 4)
after my `DECISION: REJECT` on `098790b`
(`docs/audit/Notebook_Studio_Phase1_Auditor_Decision.md` §5, reason 1 = AUD-1, reason 2 = evidence).

**Independence statement.** I did not author the candidate code, the tests, the fixtures, the configs, the
CI workflow, the implementation record, or any QA/QC report. My prior decision is unchanged and was not
edited. Every number below was produced by a command I ran myself against the frozen candidate; the
negative controls, the recovery-mode probes and the WebKit pass were built by me **outside** the repository
(`C:\Users\jmc53\AppData\Local\Temp\opencode\`: `auditor2_repro.mjs`, `aud2-ctrl-098790b\`, `aud2-ctrl-8321e8c\`,
plus last round's `auditor_repro.mjs` / `auditor.webkit.config.mjs`). I modified **no** repository file other
than this document, and ran no `commit`, `push`, `merge`, `PR`, `reset`, `clean`, `stash`, `checkout` or
worktree operation. The controls use directory junctions to the repo's `node_modules`; nothing was written
into the repo except the gitignored `test-results/`.

| Item | Value |
| --- | --- |
| Repository / branch | `C:\Git\notebook_studio` — `wp/phase1` |
| Frozen candidate HEAD | `c5554e253e2d3e0176bb123c260f0eb866c12558` — **MATCH** |
| Pinned baseline | `8321e8c00ff917cc61c97964bfd6365610f15137` |
| Candidate app blob | `f0dae4680f4706fa756a49918dbd411053728418` — **MATCH** |
| Prior rejected candidate | `098790b` (app blob `aa41c061…`) — used as my pre-fix control |
| Environment | Windows, Node v24.20.0, Playwright 1.65.1 (`npx --no-install`, local binary) |
| **Decision** | **G1 ACCEPTED — `DECISION: APPROVE`** |

---

## 1. Identity, tree state and iteration scope — verified

| Check | Command | Result |
| --- | --- | --- |
| HEAD / branch | `git rev-parse HEAD`, `git rev-parse --abbrev-ref HEAD` | `c5554e253e2d3e0176bb123c260f0eb866c12558` / `wp/phase1` |
| Tree | `git status --short` | **only the five untracked audit reports** (4 prior + this one); no tracked file modified; re-checked after the last run |
| App blob | `git hash-object scripts/notebook-studio.html` | `f0dae4680f4706fa756a49918dbd411053728418` |
| App blob at HEAD | `git rev-parse HEAD:scripts/notebook-studio.html` | identical — working tree == committed blob |
| History | `git log --oneline -8` | `c5554e2`, `53bc1af`, `4090f84`, `3c54ecb`, `098790b`, `afed4b0`, `27f1c48`, `052195e` — the stated chain |
| **`c5554e2` is record-only** | `git show c5554e2 --stat` | 1 file, +3/−3, `docs/remediation/…Implementation_Record.md` only. No app/test diff from `53bc1af` — **confirmed** |
| Iteration-4 scope | `git diff --name-status 098790b..HEAD` | exactly 3 files: record (`M`), `scripts/notebook-studio.html` (`M`), `tests/phase1-persistence.spec.js` (`M`). CI, both configs, package files, helpers, import spec untouched |
| Pinned plan | `git log --oneline -2 -- notebook_studio_remediation_plan.md` | last touch `d425061` — **still unmodified** |
| Rollback fixture | `git log --oneline -2 -- tests/fixtures/rollback-baseline.html` | last touch `c6c81fa` (added) |
| **Fixture fidelity** | `git hash-object tests/fixtures/rollback-baseline.html` vs `git rev-parse 8321e8c:scripts/notebook-studio.html` | both `d0dddc013c760e3047907d3c7948cede9be85a5a` — **still byte-identical to the baseline app** |
| `git diff --check 8321e8c..HEAD` | exit 2 | findings in **exactly the two documented exception files** (`notebook_studio_remediation_plan.md:3-10`, `tests/fixtures/rollback-baseline.html:1277`) |
| Scoped whitespace check | `git diff --check 8321e8c..HEAD -- scripts/ tests/ package*.json playwright*.config.js .github/` | only the fixture exception; **app, all specs, harness, configs, CI clean** |

Identity hashes I recomputed from the working file:

| Item | Record claim | My measurement | Result |
| --- | --- | --- | --- |
| CRLF SHA-256 | `be504467247a1aa70950f4ecbd43d4464741aa071a16cd2f64c63a359808aa26` | identical | **MATCH** |
| CRLF bytes / lines | 140,716 / 3,757 | 140,716 / 3,757 | **MATCH** |
| LF bytes | 136,959 | 136,959 | **MATCH** |
| **LF-normalized SHA-256** | `f3c20e1b76b27e42bdd6ffd2230764a56aaaa1da82f95c210c8f7f897369c502` | **`f3c20e1b76b27e42bdd6ffd2230764a56aaaa1da82f95c210c8f7f897369c502`** | **MATCH** — QA's I4-1 is genuinely corrected by `c5554e2` |
| Inline script length | 98,487 chars | `inline script 1: OK (98487 chars)` | **MATCH** |

## 2. Evidence I independently reran

| # | Command (from the repo root) | Exit | Result |
| --- | --- | --- | --- |
| F1 | `npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox` | 0 | **188 passed / 0 failed / 0 skipped** (1.5 m); 94 per browser; 12 of them the new `AUD-1` rows |
| F2 | `npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox` | 0 | **2 passed** (4.9 s) |
| F3 | `npx --no-install playwright test --list` | 0 | **Total: 190 tests in 3 files** |
| F4 | `npx --no-install playwright test tests/phase1-persistence.spec.js --grep "AUD-1\|N1-15\|N1-16" --repeat-each=5` (chromium+firefox, both origins) | 0 | **100 passed / 0 failed** — the new rows and the N1-15 in-task pin are deterministic |
| F5 | `node tests/check-inline-syntax.mjs` | 0 | `inline script 1: OK (98487 chars)` |
| F6 | static audit of `tests/` | — | **48 test blocks** (35 persistence + 12 import + 1 rollback) = the reported per-suite counts; **no `.skip` / `.only` / `.fixme` / `.todo` / `test.fail`** |
| F7 | `git diff 098790b..HEAD -- tests/` removed lines | — | **exactly 3, none containing `expect(`** (a comment, the `before` capture rewritten as `beforeRaw` + `JSON.parse`, and the `page.evaluate` line now assigned to `storedAtCancel`). No assertion removed, relaxed or skipped |
| F8 | app diff marker sweep (`runCell`/`execute*`/`renderMarkdown`/`sanitize`/`DOMPurify`/`innerHTML`/`eval`/`new Function`/`postMessage`/`BroadcastChannel`/Bus functions) | — | **zero hits** — no Phase 2/3/4 behavior touched |
| F9 | storage-key sweep of the candidate app | — | `np_notebook_state`, `np_theme`, `np_layout_width`, `gemini_studio_bus`, `gemini_studio_transfer_queue_v1` + **one** addition `np_notebook_state_recovery`; the only `setItem(STATE_KEY)` (`:1809`) sits **after** the recovery guard (`:1788`) |
| F10 | test-hook sweep | — | app `window.*` assignments are only `dismissError` (`:1454`), `copyErrorText` (`:1473`), pre-existing `nbVars` (`:3001`); iteration-4 app diff has **no** `window.`/`__nb`/`mock`/`stub` addition — the IIFE exposes no internal hook, so app functions cannot be mocked |
| F11 | **my own controls, built out-of-tree with byte-verified app blobs** | | |
| F11a | `%TEMP%\opencode\aud2-ctrl-098790b` (app blob verified `aa41c0618c25a065f033e91d6a2a670d3809c00b`) + current specs, `--grep "AUD-1"` | 1 | **12 failed / 0 passed of 12**, every one at `expect(received).toBe(expected)` with "Expected 1 line / Received 12 lines" — i.e. the edited string replaced by the 12-line starter cell = the **exact AUD-1 data-loss signature**, 4 executions each of switch / close-inactive / load-demo |
| F11b | `%TEMP%\opencode\aud2-ctrl-8321e8c` (app blob verified `d0dddc013c760e3047907d3c7948cede9be85a5a`) + current specs, `--grep "AUD-1"` | 1 | **12 failed / 0 passed of 12**, every one at `Expected substring: "Recovery mode"` (baseline has no recovery mode) |
| F12 | **my own recovery probe** `%TEMP%\opencode\auditor2_repro.mjs` — chromium + firefox + **webkit**, `file://` + loopback HTTP, with a `Storage.prototype.setItem` spy | — | **30 checks, 0 issues** — see §3 |
| F13 | Last round's WebKit pass on the rejected candidate | — | 89 executions (88 + 1 rerun-verified), reproduced AUD-1 on WebKit; documented in record §9 as *the auditor's* run on `098790b`, not re-run by the coder — accurate |

**Controls I did not rerun** (stated as residual uncertainty, not as a pass): the historical full
negative-control matrix (`172dbca` 32/8 of 40, 28/8 of 36, 124/52 of 176, 104/32 of 136), the
Chrome/Edge system-channel run, and the GitHub Actions workflow (never executed on `ubuntu-latest`; static
review only). I verified the *decision-relevant* controls myself (F11a/F11b), and none of the un-repeated
figures is load-bearing for the gate — the fix stands on F1–F12 plus my own probe.

## 3. My own probe — the defect I rejected for is gone

`auditor2_repro.mjs` seeds unparseable `np_notebook_state`, lets the app enter recovery mode, edits a real
CodeMirror cell, and drives the real UI. Results per browser × origin (all 6 cells identical):

| Probe | Result (chromium / firefox / webkit × file:// / HTTP) |
| --- | --- |
| A — recovery: edit → switch tab → switch back | **KEPT** in 6/6 (`"AUD2-EDIT-SWITCH"`); previously **LOST** in 6/6 |
| B — recovery: edit → close an **inactive** tab | **KEPT** in 6/6; `prompts=0` (inactive close still silent); tab removed |
| C — recovery: edit → Load Polyglot Demo → switch back | **KEPT** in 6/6; demo tab became active (`welcome-demo.nb`) |
| D — recovery: reload after an edit | `np_notebook_state` **byte-identical to the corrupt raw**, envelope `raw` intact, status `Recovery mode — storage not written` in 6/6 (the `pagehide`/`beforeunload` flush still refuses to write in recovery) |
| E — normal-mode controls | switch keeps the edit, dirty-active close **still prompts exactly once**, cancel keeps both tabs and the edit, browser writes do occur in 6/6 — **prompt/persistence semantics unchanged** |
| Storage-write spy | `np_notebook_state` setItem count during A/B/C = **1**, which is my own pre-boot seed; the app performed **zero** state writes in recovery mode in all 18 action cells |
| Errors | `pageerror` = 0 and console errors = 0 in all 30 checks |

WebKit is included on purpose: the coder's record (§9, §14) and QA (§7.2) both state WebKit was **not**
re-run on the fix, and nobody re-ran the committed spec set on WebKit. My probe closes exactly that gap for
the AUD-1 scenarios — chromium, firefox **and** webkit, both origins, on the fix.

## 4. AUD-1 fix disposition — verified in code, not just in the diff message

| Requirement (my rejection §5) | Implementation | Verdict |
| --- | --- | --- |
| Sync must happen even when storage writes are forbidden | `saveState()` calls `syncActiveEditorsToModel()` at `:1787`, **above** `if (recoveryInfo) return false;` at `:1788`. The guard, the return value, the payload shape (`:1790-1808`) and the single `setItem(STATE_KEY, …)` at `:1809` are untouched | **MET** — model sync without any write (spy in §3) |
| `switchNotebook` syncs directly | `:2138` sync → `:2141` `saveState()` → `:2142` id change → `:2144` `renderCells()` | **MET** |
| `closeNotebook` syncs unconditionally (incl. inactive-target close) | `:2159` sync (the `if (isActive)` condition is gone) → confirm gate still `isActive && stateDirty` at `:2160` → `:2172` `saveState()` → `:2174` `renderCells()` | **MET** |
| `loadStarterNotebook` syncs before push/switch | `:1712` sync → `:1713-1715` push/select → `:1718` `renderCells()` | **MET** |
| `moveCell` uses the shared path | inline `nb.cells.forEach(...)` loop replaced by `:2404` `syncActiveEditorsToModel()`; behavior equivalent (both copy the active notebook's live editors) | **MET** — closes my prior follow-up 2 |
| All `renderCells()` sites accounted for | 11 sites → direct sync at `:1712`, `:2138`, `:2159`, `:2183`, `:2379`, `:2404`, `:2420`, `:2433`, `:3243`, `:3550`; bootstrap (`:3741`) has no live editors (`loadState()` runs first) | **MET** — **no implicit-sync dependency remains**; even a future site relying on `saveState()` is now covered |
| No stale `cell.content` consumer | `.content` reads: the sync itself (`:1742`), inside `saveState` after the sync (`:1802`), import normalization with no live editor (`:1868`), `renderCells` model→editor seed (`:2258`), the four export handlers each preceded by their own sync (`:2861/2882/2906/2914` → `:2868/2889/2919/2921`), and two reads that prefer the live editor (`:2679`, `:3538`) | **MET** |
| Normal-mode behavior/prompt semantics unchanged | probe row E 6/6; sync does not set `stateDirty`, so the `isActive && stateDirty` gate is untouched | **MET** |

**New regression coverage** (`tests/phase1-persistence.spec.js:677`, `:702`, `:730`): three real-UI rows
(12 executions) that seed unparseable storage, enter recovery, type a real keyboard edit, perform the real
structural action, and assert the **exact** edited string survives **and** `np_notebook_state` is byte-identical
to the corrupt raw **and** the recovery envelope (`type`/`schemaVersion`/`raw`/`reason`/`capturedAt`) is intact
**and** the status still says `Recovery mode` **and** `mon.expectNone()`. They are genuine reproducers, not
tautologies: **12/12 fail on `098790b` with the data-loss signature** and **12/12 fail on `8321e8c` at the
recovery assertion** (F11), **12/12 pass on the candidate**, and **60/60 green under `--repeat-each=5`** (F4).
**N1-15's in-task pin** (`:357-368`) reads `localStorage['np_notebook_state']` inside the same
`page.evaluate` as the close click and asserts byte-identity with the pre-edit payload — my recommended
closure of I3-1, present and deterministic (20/20 executions).

## 5. G1 exit-criteria checklist

| Criterion (plan §4 / handoff §11) | Verdict | Evidence |
| --- | --- | --- |
| **Fresh edits survive every save path** | **PASS** | N1-05, FAIL-4a/b, N1-27..29b green (F1); capture-before-await at `:3405+`; spy confirms no premature writes |
| **Fresh edits survive every export path** | **PASS** | N1-01..N1-07 green; direct sync at all four exports + backup + native save; my recovery-mode export probe 6/6 (last round) |
| **Fresh edits survive every switch path** | **PASS — previously FAIL** | `:2138` direct sync; my probe A 6/6 KEPT on chromium/firefox/webkit × file/HTTP (was 6/6 LOST); committed row at `:677` fails 12/12 pre-fix (F11a) |
| **Close behavior predictable** | **PASS** | `:2159` unconditional sync + unchanged `isActive && stateDirty` gate; N1-15/16/17 and probe E/B green; in-task cancel-no-write pin added |
| **Corrupted/quota-limited storage does not destroy recoverable notebooks** | **PASS** | N1-10..N1-14, FAIL-9 green; probe D: corrupt raw byte-identical after actions *and* after reload; envelope intact; zero app state writes in recovery |
| **Import errors never partially mutate active state** | **PASS** | N1-21..N1-26b with byte-exact "storage unchanged" assertions; validation completes before any mutation (`:3231-3372`) |
| **Every N1 row passes on the frozen candidate in Chromium and Firefox on valid origins** | **PASS** | 188/188 (F1), 190 listed (F3), 2/2 rollback (F2), 100/100 stability (F4) |
| **No required scenario converted to a pass by omission** | **PASS** | The recovery-rebuild scenarios are now committed rows with verified pre-fix failures; every remaining unverified item is explicitly listed as unrun in record §9, and the WebKit misstatement is corrected |
| **Storage keys / transfer contract unchanged** | **PASS** | F9; no Bus/message-shape diff hits (F8) |
| **No output persistence added** | **PASS** | `saveState` serializes `id, type, language, content, executionCount` only (`:1798-1804`) |
| **No Phase 2 security change** | **PASS** | F8 zero hits |
| **No severe unexplained regression; features smoke-tested** | **PASS** | N1-30 green on both origins/browsers; probe E unchanged; 0 pageerrors in 30 probe cells |
| **Rollback compatibility demonstrated** | **PASS** | F2 2/2; fixture still byte-identical to `8321e8c` (§1) |
| **Evidence packet accurate (my prior reason 2)** | **PASS** | record §2 N04 row now carries an explicit "the promise did not hold in recovery mode" correction; §13 supersedes the completed-audit claim and the stale clause was deleted per I4-2; §9 now states WebKit **is** installed/runnable, attributes the 89-execution pass to the auditor and says it was not re-run on the fix; LF digest corrected to the value I measured; §14 records the AUD-1 register, controls and scope |

## 6. Remaining non-blocking follow-ups

Carried forward (already in record §14, none affects G1):

1. **No UI route clears a `reason: 'repaired'` envelope.** `registerRecoveryCommands()` only registers the two actions while `recoveryInfo` is set, so a repaired payload's recovery key persists until devtools. Add a clear/overwrite path.
2. **`applyImportedNotebooks` toast wording** (`:3249`) says *"browser save failed"* when recovery mode deliberately skips the write; *"storage not written (recovery mode)"* is truer.
3. **Close-dirty semantics are global-`stateDirty`-based** (record §11): ~1.2 s after an edit, closing a tab no longer prompts and the next save drops that notebook from storage. Documented, predictable, accepted for G1; revisit disk-aware or per-notebook dirty tracking in Phase 2.
4. **CI**: the workflow has never run on `ubuntu-latest` (static review only) and does not execute `tests/phase1-rollback.spec.js`; `playwright.config.js` keeps Chromium + Firefox per handoff §9 while WebKit is in fact runnable — if Safari support matters, make that a deliberate matrix decision.
5. **Automation-unverifiable**: real OS File System Access picker behavior (labeled doubles only), Pyodide/Python and SQL engines unexercised (out of scope, code untouched), CDN dependency / no offline mode, and the workstation-specific plain-`npx` registry hang.

New this round (auditor observations, all minor):

6. **`syncActiveEditorsToModel()` now runs outside `saveState()`'s `try`** (`:1787` before `:1789`). The helper is null-guarded (`:1732`, `:1736`), but a hypothetical editor throw would propagate to the caller instead of degrading to the honest-failure branch. Consider wrapping it, or leaving as-is with a comment.
7. **Close-during-pending-native-write is implemented but untested**: the rename is guarded by `notebooks.find(id)` and `fileHandles.delete(id)` exists, yet no committed row closes a notebook while a write is pending. Add it with the Phase 2 native-I/O work.
8. **The `moveCell` inline loop was behaviorally equivalent**, so iteration 4's routing is a policy single-sourcing, not a fix — worth keeping out of the "defects fixed" tally in future summaries.

## 7. Conclusion

Both blocking reasons from my rejection are closed on evidence I produced myself:

- **Reason 1 (AUD-1)** — the recovery-mode sync bypass is removed at the root (`saveState()` syncs above the
  guard while still never writing) **and** at each of the three rebuild sites, `moveCell` now shares the single
  path, and all 11 `renderCells()` sites have a direct sync. My own probe flips from 6/6 silent loss to 6/6
  survival across chromium, firefox and webkit on both origins, with zero app writes to `np_notebook_state`
  in recovery and the corrupt raw byte-identical after reload; normal-mode switch/close/prompt behavior is
  measurably unchanged.
- **Reason 2 (evidence)** — §2/§9/§13 now describe what the code actually does, the WebKit claim is corrected
  and correctly attributed, and the LF digest in the record equals the one I computed independently.

The three new rows fail 12/12 on the exact revision I rejected and 12/12 on the pinned baseline, pass on the
candidate, and are stable at 100/100 repeats. Scope remains confined to one application file plus tests, with
no storage-key, contract, dependency, output-persistence, execution-engine or security change; the pinned plan
and the byte-faithful rollback fixture are untouched. 188/188, 2/2, 190 listed, blob/byte/hash identities
reproduced.

**Gate G1 is accepted for Phase 1** on candidate `c5554e2` (app blob `f0dae4680f4706fa756a49918dbd411053728418`,
parent chain `3c54ecb` → `4090f84` → `53bc1af` → `c5554e2`, baseline `8321e8c`). Phase 2 may proceed. The items
in §6 are follow-up work, not gate conditions; §6.1, §6.3 and §6.4 should be tracked explicitly against N02/N03
(sanitization), N17 (picker/UX) and the CI batch.

DECISION: APPROVE
