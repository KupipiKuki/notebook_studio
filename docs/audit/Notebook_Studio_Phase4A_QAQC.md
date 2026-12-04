# Notebook Studio - Phase 4 P4-A independent QA/QC report (`.nb` document format v1 and JSON exact round trips)

Reviewer: independent QA/QC (spawned reviewer; not the P4-A coder and not the Phase 4 auditor).
Date: 2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
**`1e17eea20d4232d0294537e35d0101ea6739c060`** ("Phase 4 P4-A follow-up: notebook-id collision
repair row (S5-04b)") on top of `7c8fa35` (P4-A) and `34e355d` (Phase 4 handoff), baseline
`b2883f5` (Phase 3 complete, Gate G3 declared). The working tree was clean at the start and end of
the review; the only repository change made by this review is this report.

**P4-A QA/QC verdict: PASS WITH FINDINGS.**

The P4-A application change is confined to the authorized document-format/export/import areas, the
exported `.nb` and JSON documents share one versioned builder, legacy imports still work, unknown
format/version documents are rejected before mutation, a non-colliding notebook id survives an exact
round trip, a colliding id is regenerated and logged (never merged), and a running cell exports a
null count with no output. The committed matrix, the pre-P4 negative control, P1/P2/P3 regressions,
stability, rollback and the six independent mutants all behave as required. The findings are
non-blocking test-coverage/documentation gaps; no application defect was found.

**Gate G4 is not declared by this report.** P4-A contributes the document-format and JSON/`.nb`
round-trip evidence only; P4-B..P4-F are not implemented, and the declaration belongs to the
independent auditor.

---

## 1. Reviewed submission and scope

- **Commit under review:** `1e17eea` (S5-04b follow-up) plus its parent `7c8fa35` (P4-A). The
  `b2883f5..HEAD` diff touches eight files: the app, the new P4-A spec, the three authorized
  prior-test updates, the Phase 4 handoff, the Phase 4 implementation record and the cycle log.
- **Application scope reviewed:** `NB_FORMAT`/`NB_FORMAT_VERSION`; `buildNotebookDocument`;
  `persistedNotebookJson` and `exportJson` both using it; `notebookDocumentError` and the
  `.nb`/`.json` envelope call in `parseNotebookDocument`; `applyImportedNotebooks` id preservation
  and collision repair; running-cell `executionCount` nulling. `tests/phase4-a-format.spec.js`
  S5-01, S5-02, S5-03a, S5-03b, S5-04, S5-04b, S5-05, S5-06.
- **Authorized prior-test updates reviewed:** S4-33 in `tests/phase3-f-static-guards.spec.js` and
  the three top-level JSON/`.nb` key-set assertions in `tests/phase2-security.spec.js` and
  `tests/phase2-qa-strengthening.spec.js`.
- **Explicitly out of scope:** P4-B (Jupyter), P4-C (Markdown fences), P4-D (Studio Bus v2),
  P4-E (failure UX/HTML reopen), P4-F (static guards/final package). None is implemented or claimed.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md` §7 and Gate G4;
  `docs/remediation/Notebook_Studio_Phase4_Handoff.md` §3.1, §5, §12.3, Addenda A/B;
  `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` §1;
  `docs/remediation/Notebook_Studio_Cycle_Log.md` P4-A entries; the Phase 3 audit/QA reports for
  format.

---

## 2. Identity and no-application-change verification

Independently re-derived from the working tree and from git, before and after all runs and mutants:

| Item | Value |
| --- | --- |
| HEAD | `1e17eea20d4232d0294537e35d0101ea6739c060` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `9587dafb161728907181cb67c6d32f96ecf8bf1b` |
| App SHA-256 (CRLF working tree) | `52FB30151D5A057CC825BA54F6BAD457B23C681DF971FC413425B74344D077A0` |
| Bytes | **212,909** |
| CRLF pairs | **5,331** |
| Lines | **5,332** |
| Pre-P4-A control file (`%TEMP%\opencode\notebook-studio-pre-p4.html`) | git blob `511778be5308db66320b0b2dc98784a6daf71412`; 204,972 LF bytes |
| `git diff b2883f5..HEAD -- scripts/notebook-studio.html` | 7 hunks, 75 insertions / 14 deletions, all in the P4-A areas |

The seven app hunks are: the two document-format constants (2102), `exportJson` using the builder
(4307), `applyImportedNotebooks` id preservation/collision repair (4669), `notebookDocumentError`
(4699), the `.nb`/`.json` envelope call in `parseNotebookDocument` (4746), `buildNotebookDocument`
(4819) and `persistedNotebookJson` (4834). No other app hunk exists.

Explicit no-change checks (diff plus source inspection):

- No storage key, `SCHEMA_VERSION`/workspace `schemaVersion`, or storage envelope change; the only
  `schemaVersion` text in the diff is a clarifying comment.
- No HTML, Markdown, Jupyter or Studio Bus export/receiver change.
- No P3-A generation/ownership, P3-B queue, run-all, teardown, SQL/timeout or P3-C..P3-E change.
- No new persisted cell field: `toPersistedCell` still emits exactly
  `id,type,language,content,executionCount`. The new `format`/`formatVersion` fields are the
  authorized top-level document envelope, not storage or cell fields.
- No `window.__nb*` test hook (grep: none), no `.only`/`.skip`/fixed sleep in the new spec.
- Import limits (`MAX_IMPORT_CHARS` 5 MB, `MAX_IMPORT_CELLS` 5000, NUL/binary, BOM, invalid JSON)
  are untouched; the only parser addition is the envelope check before cell normalization.
- The pre-P4-A control file remained blob `511778be...` after the control run (re-verified).

---

## 3. Method

1. Read the full `b2883f5..HEAD` diff for the app and the four test files; read the binding handoff
   rows, Addenda A/B and the implementation record; inspected the surrounding source for every
   changed function and for the export/import call sites.
2. Ran the P4-A matrix, the byte-exact pre-P4 negative control, P1 import+persistence, P2-A
   security+strengthening, P3-F static guards, the full committed matrix at `--workers=4`, the
   P4-A `--repeat-each=5` stability run, rollback, `--list`, inline syntax and spec parse.
   Browser suites were run sequentially, never concurrently.
3. Built six independent mutants as `%TEMP%` copies (never the working tree) and ran the P4-A spec
   against each with `NB_APP_PATH`; re-verified the repository blob afterwards.
4. Re-derived all counts from the saved reporter logs, not from the record.

---

## 4. Adversarial semantics review

**Envelope rules (S5-01/S5-04).** `notebookDocumentError` distinguishes: neither `format` nor
`formatVersion` = legacy accepted; a version without a format = rejected; a format other than
`notebook-studio` = rejected; a valid format without a version = rejected; a present version that
is not the integer `1` = rejected. The integer check is `typeof === 'number' && isFinite &&
Math.floor(v) === v && 1 <= v <= 1`, so `2`, `0`, `'1'`, floats and non-numbers are rejected. The
check runs for `.nb` and `.json` only (not `.ipynb`, whose P4-B validation is out of scope) and
before `normalizeNotebookRaw`, so a rejected document cannot reach `applyImportedNotebooks`.

**Same builder (S5-01).** `exportJson`, the `.nb` fallback (`downloadNotebookBackup`) and the native
save snapshot all route through `persistedNotebookJson` -> `buildNotebookDocument`. The builder emits
`format, formatVersion, id, name, cells` in that order; cells go through `toPersistedCell`
(`id,type,language,content,executionCount`). No transient field is added.

**Id preservation and collision repair (S5-02/S5-04b).** `normalizeNotebookRaw` keeps a non-empty
string notebook id; `applyImportedNotebooks` seeds a `Set` from the open notebook ids, regenerates a
colliding imported id with `uid()`, records a repair, then adds the new id to the set before pushing.
The import loop never replaces an existing notebook: a collision produces a new tab, not a merge or
overwrite. Cell ids keep the pre-existing per-notebook unique/regenerate rule.

**Committed-only export (S5-05).** Run start clears `outputModel` and sets `__runState = 'running'`;
`buildNotebookDocument` nulls `executionCount` for a running cell, so a mid-run export cannot carry a
count without its committed output. Other cells keep their committed count/output. The export
handlers call only `syncActiveEditorsToModel()` and `downloadFile`; they do not call `saveState()`.
The document envelope is never written to `np_notebook_state`.

**Atomic failure.** Both import call sites (`#fileInput` and the native-open path) return before
`applyImportedNotebooks` when `parseNotebookDocument` returns `ok: false`; the single-notebook strict
normalizer builds cells locally and returns an error without touching global state. A
workspace-shaped document that contains some invalid notebooks is a documented repair (valid tabs
import, invalid entries dropped and reported), not an atomic-failure path.

No path was found where a malformed single document mutates workspace state before failing, and no
path was found where an id collision merges or overwrites a notebook.

---

## 5. Authorized prior-test contract updates (reviewed, not weakened)

The `b2883f5..HEAD` diff changes no prior test other than the following four files' authorized lines
(`git diff --name-only` lists only these plus the new P4-A spec):

| File | Change | Review result |
| --- | --- | --- |
| `tests/phase3-f-static-guards.spec.js` (S4-33) | Live-app SHA-256/blob/byte/CRLF/line computation replaced by the frozen Phase 3 literals `511778be...`, `1976EFE2...`, `210,242`, `5,270`, `5,271`. | Authorized re-anchor. Still asserts the record contains the exact frozen identity and still asserts `Gate G3`, `7399ffe`, the trust-model Phase 3 markers and the `Gate G3 was declared by the independent auditor` anchor, the decision's `Gate G3: DECLARED` plus identity, and the handoff sections. No anchor was removed. |
| `tests/phase2-security.spec.js` (S2-07) | One top-level key set `['cells','id','name']` -> `['cells','format','formatVersion','id','name']`. | Exactly the documented §3.1 envelope. The per-cell `PERSISTED_KEYS` assertion and the transient-key absence checks are unchanged. |
| `tests/phase2-qa-strengthening.spec.js` (`.json` and `.nb` rows) | Same top-level key-set update in two places. | Same contract; per-cell and transient checks unchanged. |
| `tests/phase4-a-format.spec.js` | New P4-A spec. | New file, 391 lines, no prior assertion touched. |

No assertion was weakened: the three P2 changes add the two documented envelope fields to an exact
key-set comparison, and S4-33 still pins the exact frozen Phase 3 identity and every
record/trust/decision/G3 anchor. The live-app identity guard moves to P4-F S5-29 (not yet
implemented); see Residuals.

---

## 6. Evidence (independently reproduced)

All browser suites were run sequentially. The P4-A and stability runs used the default worker count;
the full matrix used `--workers=4`. No retry was configured locally and no flake was observed.

| Check | Command | Result |
| --- | --- | --- |
| P4-A matrix | `npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --reporter=list` | **32/32 passed** (16 Chromium, 16 Firefox; 16 `file://`, 16 `http://`; 8 per browser per origin) |
| Negative control | same spec with `NB_APP_PATH=%TEMP%\opencode\notebook-studio-pre-p4.html` | **16 failed / 16 passed** (8/8 per browser, 8/8 per origin) |
| P1 import + persistence | `npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --project=chromium --project=firefox --reporter=list` | **232/232 passed** (116 Chromium, 116 Firefox; 116 `file`, 116 `http`) |
| P2-A security + strengthening | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **82/82 passed** (41 Chromium, 41 Firefox; 40 `file`, 40 `http`, 2 static S2-12) |
| P3-F static guards | `npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --reporter=list` | **6/6 passed** (3 Chromium, 3 Firefox; static) |
| Full committed matrix | `npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list` | **552/552 passed** (276 Chromium, 276 Firefox; 270 `file`, 270 `http`, 12 static) in 6.5 min |
| Stability | `npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list` | **160/160 passed** (80 Chromium, 80 Firefox; 80 `file`, 80 `http`) |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2/2 passed** |
| Test list | `npx playwright test --list` | **552 tests in 13 files** |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK (169,720 chars)** |
| Spec parse | `node --check tests/phase4-a-format.spec.js` (and S4-33 file) | **OK** |
| Whitespace | `git diff --check b2883f5..HEAD` | **clean** |

P4-A per-row result (each row 4/4: Chromium/Firefox x `file`/`http`): S5-01, S5-02, S5-03a, S5-03b,
S5-04, S5-04b, S5-05, S5-06 all pass. The S5-04/S5-04b split and the S5-03a/S5-03b split are clean:
each starts from its own fresh context and neither reloads over seeded storage.

---

## 7. Negative control (byte-exact pre-P4-A app)

The control file was extracted from blob `511778be...` (204,972 LF bytes; git-blob identity
re-verified before and after the run). Per-row classification on all four browser/origin
combinations:

| Row | Chromium file | Chromium http | Firefox file | Firefox http | Classification |
| --- | --- | --- | --- | --- | --- |
| S5-01 | FAIL | FAIL | FAIL | FAIL | Discriminator (no envelope) |
| S5-02 | PASS | PASS | PASS | PASS | Pre-green round-trip lock (legacy importer already preserved id/name/cells) |
| S5-03a | PASS | PASS | PASS | PASS | Lock (legacy import already worked) |
| S5-03b | PASS | PASS | PASS | PASS | Lock (workspace import already worked) |
| S5-04 | FAIL | FAIL | FAIL | FAIL | Discriminator (version ignored) |
| S5-04b | FAIL | FAIL | FAIL | FAIL | Discriminator (no collision repair) |
| S5-05 | FAIL | FAIL | FAIL | FAIL | Discriminator (stale count) |
| S5-06 | PASS | PASS | PASS | PASS | Lock (limits already enforced) |

**16 failed / 16 passed**, exactly the classification in handoff Addendum B. The four
discriminators fail on every combination; no row was skipped or weakened.

---

## 8. Independent mutant evidence

Six mutants were made only as `%TEMP%` copies of the candidate app and run with `NB_APP_PATH`
(Chromium + Firefox, all rows). The repository blob was re-verified as `9587dafb...` afterwards.

| Mutant | Change | Failed rows (of 4 combinations each) | Caught? |
| --- | --- | --- | --- |
| (a) | Drop `formatVersion` from `buildNotebookDocument` | S5-01 (4) and S5-02 (4) - the re-imported document is rejected because it has a format without a version | Yes (8 failed / 24 passed) |
| (b) | Drop the `notebookDocumentError` call in `parseNotebookDocument` | S5-04 (4) | Yes (4 failed / 28 passed) |
| (c) | Always regenerate the notebook id (no preservation) | S5-02 (4) and S5-04b (4) | Yes (8 failed / 24 passed) |
| (d) | Drop the collision dedupe in `applyImportedNotebooks` | S5-04b (4) | Yes (4 failed / 28 passed) |
| (e) | Drop the running-cell `executionCount` nulling | S5-05 (4) | Yes (4 failed / 28 passed) |
| (f) | A rejected envelope pushes/renders a notebook before returning the error | S5-04 (4) | Yes (4 failed / 28 passed); S5-06's rejected inputs fail before the envelope branch, so it does not catch this mutant |

No mutant survived. Mutant (f) confirms the atomicity assertion in S5-04 detects state mutation on
the rejection path; S5-06 remains a lock for the pre-parse/limit rejections.

---

## 9. Findings

### QA-P4A-01 (Low - S5-05 does not assert the byte-identical storage snapshot promised by handoff §5.2)

Handoff §5.2/S5-05 requires `np_notebook_state` to be byte-identical before and after each export.
The committed row only asserts that `stored.format`/`stored.formatVersion` are absent and that
`schemaVersion` is absent or `1` (`tests/phase4-a-format.spec.js` lines 342-346). The behavior is
correct today - `exportJson`/`exportHtml`/`downloadNotebookBackup` never call `saveState()` - but a
future regression that writes the workspace during an export would not be caught by this assertion.
Evidence: spec lines 342-346; app export handlers at lines 4306-4314 and 4261; save path at
4901-4909. Suggested closure: capture the raw storage string before the first export and compare it
byte-for-byte after the JSON and HTML exports. Non-blocking; no application defect.

### QA-P4A-02 (Low - repair-log assertions are weaker than the handoff rows)

Handoff S5-02 says the clean round trip produces "no repair notes"; S5-04b says "one collision-repair
log entry is recorded". The committed spec does not assert the absence of repairs on S5-02
(lines 170-175), and S5-04b only asserts `errorCount >= before + 1` (line 302), not exactly one
entry or the collision message. Because `logError` increments a deduplicated count, two repair
records would also satisfy `>= +1`. Evidence: spec lines 170-175 and 297-302; `logError` and the
repair push at app lines 4681-4682 and 4696-4699. Suggested closure: assert the error-count delta is
exactly one and the log/toast contains `notebook id collision`, and assert no repair log on S5-02.
Non-blocking; the implementation records exactly one repair for the tested case.

### QA-P4A-03 (Informational - §5.1 says exports never read `__runState`; Addendum A requires it)

Handoff §5.1 says exports "never read ... `__runState`", but `buildNotebookDocument` reads
`cell.__runState === 'running'` to null the count (app line 4876). Addendum A explicitly requires
withholding the running cell's `executionCount` until `commitRun`, so the implementation follows the
later clarification. This is a documentation-wording tension, not a behavior defect. Suggested
closure: reword §5.1 to permit the `__runState` read for count withholding, or clear the committed
count at run start so the builder need not inspect run state.

### QA-P4A-04 (Informational - workspace-shaped `activeId` is not remapped after a collision repair)

`applyImportedNotebooks` resolves `result.activeId` after mutating colliding ids (app lines
4676-4692). If a workspace-shaped document's `activeId` points at the notebook whose id collided,
that id no longer exists after regeneration, so the fallback selects the last imported notebook
instead of the repaired one. The notebooks themselves are all imported and no data is merged or
overwritten; only the active-tab choice in this collision edge can differ. S5-04b uses a
single-notebook document, so it does not exercise this. Suggested closure (P4-A or later): keep an
old-id -> new-id map and remap `activeId`, or note the edge as accepted behavior.

---

## 10. Residuals (not introduced as defects by P4-A)

- **Live-app identity guard is temporarily deferred.** S4-33 now pins the frozen Phase 3 identity,
  and the live identity guard is scheduled for P4-F S5-29, which is not implemented. The current
  app identity is recorded in this report and the implementation record, but no committed runtime
  guard pins it yet. Authorized by handoff §12.3; not a P4-A defect.
- **Running-cell last-committed output is not retained separately.** By design (Addendum A), a
  running cell exports no output and a null count; the previous committed output is not exported.
- **Unknown/missing import languages still default to `python`.** Documented pre-existing behavior;
  only the document-format/version mismatch is new in P4-A.
- **`.ipynb`, Markdown and HTML fidelity are P4-B/P4-C/P4-E.** Nothing is claimed here.
- **The Phase 4 storage key `gemini_studio_bus_state_v2` is P4-D.** No storage key changed in P4-A.

---

## 11. Gate G4 status

Gate G4 is **not declared** by this report. P4-A supplies only the document-format and JSON/`.nb`
round-trip evidence for the G4 clauses "format fixture round trips preserve all documented fields"
(S5-01/S5-02) and "export fidelity and safe snapshots" (S5-01/S5-05), plus the no-regression matrix.
The Jupyter clause (P4-B), Markdown clause (P4-C), at-most-once cross-studio clause (P4-D) and
failure/retry clause (P4-E) are not implemented, and the final guards/documentation (P4-F) are not
implemented. The declaration belongs to the independent auditor with exact scope and limitations.

---

## 12. Repository state and deliverable

- HEAD `1e17eea20d4232d0294537e35d0101ea6739c060`; app blob `9587dafb...`, SHA-256
  `52FB3015...`, 212,909 bytes / 5,331 CRLF / 5,332 lines, re-verified after the mutant work.
- Pre-P4-A control blob `511778be...` re-verified after the control run.
- Working tree clean before the report; the only change made by this review is
  `docs/audit/Notebook_Studio_Phase4A_QAQC.md`, committed alone with the message
  `QA/QC (independent): Phase 4 P4-A format report`. No app, test, handoff, record, cycle-log,
  prior-report or fixture file was modified; nothing was pushed, merged, reset, cleaned, stashed or
  switched.

**Verdict: PASS WITH FINDINGS (non-blocking).** The four findings are coverage/documentation gaps,
not application defects. P4-A is suitable to proceed to the independent auditor; Gate G4 remains
undeclared and P4-B..P4-F remain to be implemented.
