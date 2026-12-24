# Notebook Studio - Phase 3 P3-F independent QA/QC report (static guards, documentation, final evidence package)

Reviewer: independent QA/QC (spawned reviewer; not the P3-F coder and not the Phase 3 auditor).
Date: 2026-12-03. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
**`29bb72abb85ec2aeaef2ed33b269e56619ce3ae6`** ("Phase 3 P3-F: static guards, Phase 3 trust model,
final evidence package") on top of `007f7f0` (P3-F addendum), `e96c7af` (P3-E auditor decision),
`2a5c4b9` (P3-D amendment), `31d07ae`. At the start and end of the review the working tree was clean.

**P3-F QA/QC verdict: PASS WITH FINDINGS.**

The P3-F package is documentation/test-only, the application is byte-identical to the P3-E final,
all three P3-F rows pass on both browsers, every required regression and the full matrix are green,
and the three required mutant classes are caught. The findings are non-blocking test-coverage gaps:
S4-31/S4-33 assert less than binding handoff §17.2/§17.3 promises, so some source/document mutants
survive. No application defect and no stale G3 declaration was found.

**Gate G3 is not declared by this report.** The accumulated evidence supports the G3 clauses
(Section 10), but the declaration belongs to the independent auditor.

---

## 1. Reviewed P3-F submission

- **Commit under review:** `29bb72a` changed exactly four files: `tests/phase3-f-static-guards.spec.js`
  (new, 110 lines), `docs/security/Notebook_Studio_Trust_Model.md`, record §6 and the cycle log.
  No application file is in that commit.
- **Chain since P3-E:** `31d07ae` -> `2a5c4b9` (P3-D auditor amendment) -> `e96c7af` (P3-E auditor
  decision) -> `007f7f0` (P3-F binding addendum + P3-E wording fixes) -> `29bb72a` (this batch).
  The `31d07ae..HEAD` diff therefore also contains the two prior audit documents and the handoff
  §17 addendum; those are earlier batches, not the P3-F code change.
- **Scope reviewed:** S4-31 source invariants, S4-32 Phase 3 spec hygiene, S4-33 record/trust-model
  identity and documentation, trust model §5, record §6, and the cycle-log P3-F entry.
- **Governing documents read, not modified:** plan §6 + Gate G3; handoff §17; record §6; trust
  model Phase 3 section; prior P3-E QA report. The plan, handoff, record, cycle log, trust model,
  prior reports, helpers and fixtures were not edited by this review.

---

## 2. Identity and no-application-change verification

Independently re-derived from the file and from git, before and after all runs:

| Item | Value |
| --- | --- |
| HEAD | `29bb72abb85ec2aeaef2ed33b269e56619ce3ae6` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `511778be5308db66320b0b2dc98784a6daf71412` |
| App SHA-256 (CRLF working tree) | `1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6` |
| Bytes | **210,242** |
| CRLF pairs | **5,270** |
| Lines | **5,271** |
| `git diff 31d07ae..HEAD -- scripts/notebook-studio.html` | **empty** (`git diff --quiet` exit 0) |

The static identity test computes the same SHA-256 and git blob hash from the file at run time
(S4-33 lines 80-94); the record contains both plus `210,242`. The P3-F commit does not touch the app,
so the P3-E final identity is preserved. The working tree was re-checked clean after the mutation
work; the only repository change made by this review is this report.

---

## 3. Method

1. Re-derived the app identity, byte/CRLF/line counts and the `31d07ae..HEAD` app diff independently
   (not taken from the record).
2. Read the static spec line by line and compared it with binding handoff §17.2/§17.3, then read the
   app call sites it names (disposal, ownership gate, commit gate, run-all, Pyodide queue, SQL,
   timeouts, Markdown gate, runner frame, BroadcastChannel, palette reset).
3. Ran every required suite sequentially, in fresh Playwright contexts, on Chromium + Firefox:
   P3-F, P3-A, P3-B, P3-C, P3-D, P3-E, P2-B, P2-A, full matrix, static stability, rollback, `--list`,
   inline syntax, spec/helpers parse and `git diff --check`. No browser suite ran concurrently.
4. Mutated a **temporary copy** of the repository at
   `%TEMP%\opencode\p3f-mut` (junction to the repository `node_modules`), never the working tree.
   The required mutants (remove a disposal/markdown/runner marker; add `.only`/`waitForTimeout`;
   alter the record identity) and four extra adversarial probes were run there.
5. Re-verified the repository app blob/SHA-256/byte count after the mutation work.
6. No push, merge, reset, clean, stash or branch switch was performed.

All runs below were first attempts. No timeout, retry, flake or skipped test is counted as a pass.

---

## 4. Static-guard review (S4-31..S4-33)

### S4-31 - source invariants

The row reads the app as text and asserts, meaningfully:

- `disposeCellInstance`/`disposeOutput` exist; inside `renderCells` the disposal call
  (`disposeCellInstance(inst)`, app line 2867) is before `cellInstances.clear()` (line 2868). The
  order is real source ordering, not a token count.
- `disposeOutput(outputBox)` (per-cell Clear Output, app line 3045) and
  `disposeOutput(inst.outputEl)` (run start / Clear All / disposal) are present.
- The ownership/commit-gate markers are present: generation check, source-change check,
  `__rendered` duplicate-log guard, `return commitRun(`, the `nb.cells.slice()` snapshot and exact
  run-all/SQL strings.
- One Pyodide queue function, the 10 s / 30 s / 500 constants, **Reset SQL Database** and
  `hasMarkdownSource` are present.
- `data-nb-js-runner` and `new BroadcastChannel(` each occur exactly once.
- No `window.__nb*` app hook and no `.skip(`/`.only(` in the app.

The assertions are genuine source locks for those tokens, and the required mutants a1-a3 are caught.
They are not semantic proofs: presence is not call-site coverage, and some §17.2.A markers are not
asserted at all (finding QA-P3F-01).

### S4-32 - Phase 3 spec hygiene

The row reads `tests/phase3-*.spec.js` and rejects `.skip(`, `.only(`, `test.fixme` and
`waitForTimeout(`. It catches b1 and b2 in another Phase 3 spec. It deliberately excludes
`phase3-f-static-guards.spec.js` itself (line 68), so it does not cover "every Phase 3 spec" as
§17.2.B says (finding QA-P3F-03).

### S4-33 - record/trust-model identity and documentation

The row pins the computed CRLF SHA-256, the computed git blob hash and the comma-formatted byte
count in the record. Those checks are exact and the identity mutant c is caught. The trust-model
checks are only four substrings (`Phase 3`, `pyodide`, `sql`, `retention`) plus `Gate G3`; the
record check is only `Gate G3`. It does not assert CRLF/line identity, the trust-model coverage list
from §17.2.C, or the "undeclared" G3 status (finding QA-P3F-02).

---

## 5. Evidence (independently reproduced)

| Check | Result | Time |
| --- | --- | --- |
| P3-F static guards (3 rows x Chromium/Firefox) | **6/6 passed** | 0.8 s |
| P3-A `phase3-determinism.spec.js` | **28/28 passed** | 28.4 s |
| P3-B `phase3-b-pyodide-queue.spec.js` | **24/24 passed** | 29.9 s |
| P3-C `phase3-c-run-all.spec.js` | **28/28 passed** | 23.3 s |
| P3-D `phase3-d-retention.spec.js` | **32/32 passed** | 1.0 m |
| P3-E `phase3-e-runtime-limits.spec.js` | **20/20 passed** | 14.9 s |
| P2-B `phase2b-js-isolation.spec.js` | **66/66 passed** | 40.2 s |
| P2-A `phase2-security.spec.js` + `phase2-qa-strengthening.spec.js` | **82/82 passed** | 32.8 s |
| Full committed matrix, both projects, `--workers=4` | **520/520 passed** | 5.8 m |
| Static stability, `--repeat-each=5` | **30/30 passed** | 3.4 s |
| Rollback | **2/2 passed** | 4.8 s |
| `npx playwright test --list` | **520 tests in 12 files** (260 Chromium / 260 Firefox) | - |
| `node tests/check-inline-syntax.mjs` | **OK (167,058 chars)** | - |
| Spec/helpers/config parse (`node --check`) | **0 failures** | - |
| `git diff --check` | **exit 0, clean** | - |

The full matrix was quiet (no concurrent suite); all 520 rows passed. The earlier P3-E 512/514
attempt is not reproduced here and is not counted as a pass; this report's full run is 520/520.

---

## 6. Mutant evidence

All mutants were made in the temp copy. The repository app was re-verified at blob `511778be...` and
SHA-256 `1976EFE2...` after the work.

| ID | Temporary change | Result | Caught by |
| --- | --- | --- | --- |
| a1 | Removed `disposeOutput(outputBox)` from the per-cell clear path | **S4-31 fails** | line 33 (`toContain('disposeOutput(outputBox)')`) |
| a2 | Removed the `hasMarkdownSource` declaration and its condition | **S4-31 fails** | line 53 (`toContain('hasMarkdownSource')`) |
| a3 | Removed the `data-nb-js-runner` attribute from the runner frame | **S4-31 fails** | line 56 (count 0, expected 1) |
| b1 | Added `.only` to a test in `phase3-e-runtime-limits.spec.js` | **S4-32 fails** | line 73 (`.only(`) |
| b2 | Added `await page.waitForTimeout(1);` to the P3-E spec | **S4-32 fails** | line 75 (`waitForTimeout(`) |
| c | Changed the record blob `511778be...` to `...13` | **S4-33 fails** | line 93 (blob not found) |
| d | Changed record + trust model to "Gate G3: DECLARED" (extra probe) | **S4-33 passes** | gap: only `Gate G3` substring is checked |
| e | `runCell` passes `null` instead of `isLive` to `createOutputContext` (extra probe) | **S4-31 passes** | gap: the §17.2.A isLive marker is not asserted |
| f | Reduced the trust model to a stub containing only `Phase 3`, `Pyodide`, `SQL`, `Retention`, `Gate G3` (extra probe) | **S4-33 passes** | gap: no coverage/status assertions |
| g | Added `test.only('S4-31...` to the static spec itself (extra probe) | **S4-32 passes** | gap: the spec excludes itself |

The three required mutant categories (a/b/c) all fail exactly as required. Probes d/e/f/g are
test-coverage findings, not application failures; the runtime rows for ownership, queue, run-all,
retention and docs remain green.

---

## 7. Documentation review

- **Trust model (§5, lines 163-197).** It covers run ownership/generation, the single Pyodide queue,
  run-all policy, teardown/retention, SQL scope/reset/cap, JS/Pyodide timeouts and the static guards,
  and states the real limits: no CPU/memory cap, synchronous JS still blocks the renderer, Python/SQL
  have no hard timeout or cancellation, real Pyodide/matplotlib/sql.js are labeled doubles, WebKit
  remains outside. The code call sites confirm the statements (disposal at 2828-2861, ownership at
  3251-3299, queue at 1753/3334/4451/4539, SQL at 3419-3440 and 5067, timeouts at 1666/3477/3880,
  frame/channel at 3681/4982, Markdown gate at 2992-2993). No stale figure was found. The phrase
  "source guards freeze the above invariants" is broader than the substring-level tests actually
  enforce (finding QA-P3F-01); the behavior itself is covered by the runtime rows.
- **Record §6 (lines 760-827).** The change register, guard summary, evidence table and G3 map match
  the independently measured results above (6/6, 28/24/28/32/20, 66/82, 520/520, 30/30, 2/2,
  520/12, 167,058, parse/diff clean). The identity table names `511778be...` as the branch final.
  The status line says P3-F and the final auditor decision (including G3) are pending; §6.6 says G3
  is declared only by the auditor. No stale 514/486 figure or premature declaration appears in §6.
- **Cycle log (P3-F entry, line 453).** The entry accurately describes S4-31..S4-33, the final
  evidence and the unchanged identity; "G3 remains undeclared" is explicit.
- **G3 status.** Trust model, record §6 and cycle log all leave G3 undeclared. No document under
  review asserts that G3 is declared. This is correct.

No overclaim beyond the "freeze" wording noted above and the coverage gaps in Section 8 was found.

---

## 8. Findings

### QA-P3F-01 (Low - S4-31 under-covers binding handoff §17.2.A)

**Evidence.** §17.2.A.4 requires the `createOutputContext` `isLive` guard; S4-31 has no assertion for
it. Probe e (`createOutputContext(inst.outputEl, inst, isLive)` changed to `..., null`) leaves S4-31
green 1/1. §17.2.A.3 requires the five run-all summary strings; S4-31 checks only three run-all
strings (`Run all stopped`, `Run all cancelled after `, ` cells failed`) plus one SQL truncation
string, omitting the skipped and success summaries (app lines 4110/4112). §17.2.A.2 says the commit
gate markers are in `commitRun`, and §17.2.A.1 says `disposeOutput` is on every clear path, but the
row only checks global substring presence (both dispose forms), not scoping or per-path coverage.

**Impact.** No current application defect: the runtime P3-A/B/C rows still exercise the behavior.
The gap is that the "static freeze" is weaker than the binding addendum, record §6.3 and trust-model
§5 describe.

**Recommendation.** In a test-only follow-up, assert the actual
`createOutputContext(inst.outputEl, inst, isLive)` call, the skipped/success summaries, and
optionally scope the commit/disposal markers to their function bodies. Blocking: no.

### QA-P3F-02 (Low - S4-33 does not enforce the documented G3/identity contract)

**Evidence.** §17.2.C requires the record's CRLF/line identity, a trust model covering ownership,
queue, run-all, teardown/retention, SQL and timeouts/limits, and the record's "Gate G3 ...
undeclared" status. S4-33 checks SHA-256/blob/bytes exactly but only four loose trust substrings and
`Gate G3` in both files. Probe d changes both files to "Gate G3: DECLARED" and S4-33 passes 1/1.
Probe f reduces the trust model to a five-word stub and S4-33 passes 1/1. It also does not check the
record's 5,270/5,271 counts.

**Impact.** The current documents are accurate and still undeclared (Section 7), so this is not a
stale-document finding. It is a guard gap: a future status change or trust-model deletion would not
be caught by S4-33 despite §17.3 claiming it is.

**Recommendation.** Tighten S4-33 to require an explicit "NOT DECLARED"/"undeclared" status, the
CRLF/line identity, and the §5 section headings/terms. Blocking: no.

### QA-P3F-03 (Informational - S4-32 excludes itself)

**Evidence.** S4-32 filters out `phase3-f-static-guards.spec.js` (line 68), although §17.2.B says
"every `tests/phase3-*.spec.js`". Probe g adds `test.only('S4-31...` to the static spec and S4-32
still passes. CI `forbidOnly` would catch the `.only`, but a fixed sleep in the static spec would
not be caught locally. The exclusion also avoids self-matching the guard's own
`test.fixme`/`waitForTimeout(` string literals, so including the file needs a self-safe formulation.

**Impact.** Informational; the committed static spec is clean. Recommendation: include the file with
self-safe patterns, or document the exclusion in §17.2.B. Blocking: no.

---

## 9. Residuals (unchanged, not introduced by P3-F)

- Static guards are text locks, not semantic proofs; runtime P3-A..E rows are the primary evidence.
- Retention is DOM/wrapper/handler/global-listener accounting, not heap/GC proof; reference nulling
  and the explicit wrapper removal remain code-reviewed/defensive (as documented).
- No CPU/memory cap; a synchronous JS loop blocks the renderer; Python and SQL have no hard timeout
  or cancellation; a pending Python run blocks later Pyodide work (JS stays responsive).
- Real Pyodide/matplotlib/sql.js are labeled doubles; WebKit and native OS pickers remain outside
  the committed Chromium + Firefox matrix.
- The P3-F QA findings above are test-coverage/documentation-guard gaps, not app defects.

---

## 10. G3 readiness (summary only - the auditor declares the gate)

The accumulated evidence, including this batch, supports each Gate G3 clause without the coder/QA
declaring it:

| G3 clause | Evidence | Status |
| --- | --- | --- |
| Rapid run/re-run cannot misattribute | P3-A S4-01 (generation), S4-02 (rerender), S4-05 (edit); 28/28 | Green |
| Concurrent Python output stays unambiguous | P3-B S4-07..S4-12 (one queue, sink owner, inspector, installer); 24/24 | Green |
| Tab switches cannot leak across notebooks | P3-A S4-03; P3-C S4-16; P3-D S4-23 (50-cycle switch/add/delete mix) | Green |
| Deletion/clear cannot commit stale output | P3-A S4-04a/S4-04b; P3-C S4-15; P3-D S4-24 | Green |
| 50 render cycles stay bounded | P3-D S4-21 (50 preview), S4-22 (50 delete/add), S4-23 (50 switch/add/delete); one editor per cell, 0 stale handlers, net global listeners <= 2, 1 runner frame, 1 BroadcastChannel | Green |
| Exact execution traces | P3-A/C/D/E assert exact prompts, counts, summaries and messages; no timeout/flake counted | Green |
| Retention checks | Bounded DOM/wrapper/handler/listener counts (not heap/GC); documented limit | Green, bounded |
| Runtime limits documented | P3-E 10 s JS / 30 s Pyodide / 500-row SQL; sync JS, Python/SQL cancellation limits stated | Green, documented |

**Gate G3 remains NOT DECLARED.** This report neither declares nor closes it. The evidence is
consistent with the gate clauses, but the P3-F QA findings above and the documented retention/runtime
limits are for the auditor to weigh.

---

## 11. Repository state and deliverable

- Only this report is added. No app, test, handoff, record, cycle log, trust model, prior report or
  fixture was modified.
- The app remains blob `511778be5308db66320b0b2dc98784a6daf71412`, SHA-256
  `1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`, 210,242 bytes, 5,270 CRLF
  pairs, 5,271 lines.
- Nothing was pushed, merged, reset, cleaned, stashed or switched.

```text
git add docs/audit/Notebook_Studio_Phase3F_QAQC.md
git commit -m 'QA/QC (independent): Phase 3 P3-F final guards report'
```

---

## Addendum (2026-12-03) - QA remediation closure on `c9cb1ef`

**QA-P3F-01: CLOSED. QA-P3F-02: CLOSED. QA-P3F-03: CLOSED. P3-F QA/QC verdict: PASS.**

The coder's remediation is `14c5fc2` (guards/docs) plus `c9cb1ef` (call-site isLive and
premature-G3-claim locks), on top of `88c5d04` (this report) and `29bb72a` (P3-F). The application
is still byte-identical: blob `511778be5308db66320b0b2dc98784a6daf71412`, SHA-256
`1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`, 210,242 bytes, 5,270 CRLF
pairs, 5,271 lines. `git diff --quiet 29bb72a..HEAD -- scripts/notebook-studio.html` exits 0
(empty). The coder did not modify this QA report (`git diff 88c5d04..HEAD -- docs/audit/...` empty).

### A1. Guard changes verified

- **S4-31** now asserts the `createOutputContext(outputEl, inst, isLive)` signature and the runCell
  call site `createOutputContext(inst.outputEl, inst, isLive)` (lines 46-47), all five run-all
  summary strings (stopped, cancelled, failed, success/skipped; lines 49-53), and scopes the
  commit-gate markers and the disposal-before-clear order to function windows (lines 27-44).
- **S4-33** now pins the computed CRLF-pair count and line count (lines 102-113), six trust-model
  coverage markers (`run ownership`, `queue`, `run-all`, `teardown`, `sql`, `timeout`; lines
  119-123), the normalized auditor-only G3 sentence (line 125) and rejects the literal
  `G3: DECLARED` in both documents (lines 115/126).
- **S4-32** now scans `phase3-f-static-guards.spec.js` itself and all other `phase3-*.spec.js`
  files, building the forbidden literals dynamically so the guard's own source does not self-match
  (lines 76-89).

### A2. Evidence

| Check | Result |
| --- | --- |
| P3-F static guards, both browsers | **6/6 passed** |
| Full matrix, `--workers=4`, no concurrent suite | **520/520 passed** (5.8 m) |
| Static stability, `--repeat-each=5` | **30/30 passed** |
| Rollback | **2/2 passed** |
| `--list` | **520 tests in 12 files** |
| Inline syntax | **OK (167,058 chars)** |
| Spec/helpers/config parse | **0 failures** |
| `git diff --check` | **exit 0** |

### A3. Mutant closure (temp repo copy, not the working tree)

| Probe | Change | Result |
| --- | --- | --- |
| a | `runCell` calls `createOutputContext(inst.outputEl, inst, null)` | **S4-31 fails** at line 47 |
| b1 | Record and trust changed to `Gate G3: DECLARED` | **S4-33 fails** at record line 115 |
| b2 | Trust-only `Gate G3: DECLARED` | **S4-33 fails** at trust line 125 |
| c | Trust model replaced by a five-word stub | **S4-33 fails** at the coverage-marker loop (line 122) |
| d | `test.only('S4-31...` added to the static spec itself | **S4-32 fails** at line 86 |

The repository app was re-verified at blob `511778be...` / SHA-256 `1976EFE2...` after the probes.

### A4. Residual limitations (informational, not blocking)

- **Literal/status anchor.** The premature-declaration lock is exact: the record must contain
  `G3 remains undeclared` and must not contain `G3: DECLARED`. The required `G3 remains undeclared`
  anchor currently comes from the earlier P3-D section (record line 653), not §6. An adversarial
  paraphrase that declares the gate in §6 without that exact literal (e.g. changing the §6 status
  to "Gate G3 is DECLARED", no colon) still leaves S4-33 green; that probe was run and passed.
  The committed documents themselves remain undeclared and the trust model still carries the
  auditor-only sentence, so this is a static-guard limit, not a documentation defect. A stricter
  future guard would scope the status check to §6 or match a case-insensitive
  `declared|not declared` pattern.
- **Disposal wording.** S4-31 scopes the `renderCells` disposal-before-clear order and the
  `commitRun` markers, but the two `disposeOutput(...)` assertions remain global substring checks.
  The record's "commit/disposal markers inside function windows" is therefore slightly broader
  than the implementation; the required probes are still caught.

### A5. Documentation and G3 status

The trust model still states the auditor-only rule; record §6.7 and the cycle-log entry record the
remediation and the unchanged identity (with the two literal/wording limits noted in A4); no
document asserts a premature gate declaration. **Gate G3 remains NOT DECLARED.** The G3-readiness summary in Section 10 is unchanged:
the evidence supports the rapid-run, concurrent-Python, tab-switch, deletion, 50-cycle, exact-trace
and bounded-retention clauses, with the documented retention/runtime limits, and the auditor owns
the decision.

### A6. Repository state

Only this report is modified by the closure commit. Nothing was pushed, merged, reset, cleaned,
stashed or switched.

```text
git add docs/audit/Notebook_Studio_Phase3F_QAQC.md
git commit -m 'QA/QC (independent): Phase 3 P3-F guard closure'
```
