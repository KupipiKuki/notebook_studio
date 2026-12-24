# Notebook Studio — Phase 4 P4-A independent auditor decision (`.nb` document format v1 and JSON exact round trips)

Auditor: independent (spawned reviewer; not the P4-A coder, QA/QC reviewer or prior-phase auditor). Date:
2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`a8d068a9581a01063ab2094b1311b72dcd9b9c40` ("QA/QC (independent): Phase 4 P4-A QA-P4A-01..04
closure"), on top of `2648694` (QA remediation), `4936c74` (QA report), `1e17eea` (S5-04b), `7c8fa35`
(P4-A), `34e355d` (Phase 4 handoff) and baseline `b2883f5` (Phase 3 complete, Gate G3 declared). The
working tree was clean at the start and end of the audit; the only repository change made by this
review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §7 and Gate G4;
`docs/remediation/Notebook_Studio_Phase4_Handoff.md` §3.1, §5, §12.3 and Addenda A/B;
`docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` §1 (including §1.9);
`docs/audit/Notebook_Studio_Phase4A_QAQC.md` (including the amended PASS and addendum);
`docs/remediation/Notebook_Studio_Cycle_Log.md` P4-A entries; and the Phase 3 auditor/QA decisions for
format/identity precedent.

**P4-A decision: PASS (approved with non-blocking findings AUD-P4A-01..04).** The application change is
confined to the authorized document-format/JSON/import areas, the `.nb` and `.json` documents share one
versioned builder, legacy documents still import, unknown format/version documents are rejected before
state mutation, non-colliding notebook ids survive an exact round trip, collisions are regenerated and
logged without merge/overwrite, and a running cell exports `null` with no partial output. The
committed matrix, byte-exact pre-P4 negative control, prior-phase regressions, stability, rollback and
seven independent mutants all behave as required. No application defect was found in the P4-A scope.

**Gate G4: NOT DECLARED.** P4-A contributes the document-format and JSON/`.nb` round-trip evidence
only. P4-B (Jupyter validation/outputs/polyglot), P4-C (Markdown fences), P4-D (Studio Bus v2), P4-E
(failure UX) and P4-F (static guards/final package) remain unimplemented, and the declaration belongs
to the independent auditor after the full G4 evidence exists.

---

## 1. Reviewed submission and identity

| Item | Independently verified value |
| --- | --- |
| HEAD | `a8d068a9581a01063ab2094b1311b72dcd9b9c40` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `0286321bc7c0511a4fbd7c3a714ec0fa935a1a88` |
| App SHA-256 (CRLF working tree) | `E0D6B02D956CCCBA104DB9AF376AEF81065045AEC0676FB148D3186063F0CBFF` |
| Bytes | **213,241** |
| CRLF pairs | **5,338** |
| Lines | **5,339** |
| Pre-P4-A control (`%TEMP%\opencode\notebook-studio-pre-p4.html`) | Git blob `511778be5308db66320b0b2dc98784a6daf71412`; 204,972 LF bytes; hash-verified before and after the control run |
| `git diff b2883f5..HEAD -- scripts/notebook-studio.html` | 82 insertions / 14 deletions, all in the seven P4-A logical areas listed below |

The application diff contains only:

- `NB_FORMAT` / `NB_FORMAT_VERSION` constants next to the persistence constants (lines 2105–2108);
- `exportJson` using the shared document builder (lines 4306–4315);
- `applyImportedNotebooks` notebook-id preservation, collision repair and `activeId` remap (lines
  4670–4721);
- `notebookDocumentError` envelope validation (lines 4728–4743);
- the `.nb`/`.json` envelope call in `parseNotebookDocument` before cell normalization (lines
  4792–4795);
- `buildNotebookDocument` (lines 4875–4887);
- `persistedNotebookJson` using that builder (lines 4896–4898).

Explicit no-change checks (diff plus source inspection):

- No storage key, `STATE_KEY`, workspace `SCHEMA_VERSION`/`schemaVersion`, recovery key or storage
  envelope change; the only `schemaVersion` text in the diff is a comment. `saveState()` is untouched.
- No HTML, Markdown, Jupyter or Studio Bus export/receiver change. `exportHtml`, `exportMarkdown`,
  `exportIpynb`, the BroadcastChannel receiver and the transfer queue are outside the diff.
- No P3-A generation/ownership, P3-B Pyodide queue, run-all, teardown, SQL/timeout or P3-C..P3-E
  change.
- No new persisted cell field. `toPersistedCell` (lines 2177–2185) still emits exactly
  `id,type,language,content,executionCount`; the only new document fields are the authorized top-level
  `format` and `formatVersion`.
- No app test hook (`window.__*`, data-test hook, `NB_APP_PATH` branch or equivalent). The P4-A spec
  contains no `.only`, `.skip`, `fixme` or `waitForTimeout`.
- Import limits are unchanged: `MAX_IMPORT_CHARS` 5 MB, `MAX_IMPORT_CELLS` 5,000, NUL/binary, BOM and
  invalid-JSON handling; the parser addition is the envelope check before cell normalization.

The app blob was re-verified as `0286321...` after all browser runs and mutants; the pre-P4 control
remained blob `511778be...`; the working tree stayed clean.

---

## 2. Method and independently reproduced evidence

All browser suites were run sequentially, never concurrently. The P4-A matrix, control, P1, P2-A,
P3-F, stability, rollback, list, syntax and diff checks used the committed app. Mutants were `%TEMP%`
copies run through `NB_APP_PATH`; the repository app was never edited. `--workers=4` was used for the
full matrix and for the clean mutant (a) rerun; the default worker count was used for the P4-A matrix
and stability runs as specified.

| Check | Command | Independently observed result |
| --- | --- | --- |
| P4-A matrix | `npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --reporter=list` | **36/36 passed** — 18 Chromium, 18 Firefox; 18 `file://`, 18 `http://`; 9 rows × 4 combinations |
| Negative control | Same spec with `NB_APP_PATH=%TEMP%\opencode\notebook-studio-pre-p4.html` | **20 failed / 16 passed** — 10 failed + 8 passed per browser; 10 failed + 8 passed per origin |
| P1 import + persistence | `npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --project=chromium --project=firefox --reporter=list` | **232/232** — 116 Chromium, 116 Firefox; 116 `file`, 116 `http` |
| P2-A security + strengthening | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **82/82** — 41 Chromium, 41 Firefox; 40 `file`, 40 `http`, 2 static |
| P3-F static guards | `npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --reporter=list` | **6/6** — 3 Chromium, 3 Firefox |
| Full committed matrix | `npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list` | **556/556** — 278 Chromium, 278 Firefox; 272 `file`, 272 `http`, 12 static; 6.6 min |
| Stability | `npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --repeat-each=5 --reporter=list` | **180/180** — 90 Chromium, 90 Firefox; 90 `file`, 90 `http`; 36 per repeat (9 rows × 4 combinations), all five repeats green |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2/2** |
| Test list | `npx playwright test --list` | **556 tests in 13 files** |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK (170,052 chars)** |
| Spec parse | `node --check tests/phase4-a-format.spec.js`; `node --check tests/phase3-f-static-guards.spec.js` | **OK** |
| Whitespace | `git diff --check b2883f5..HEAD` | **clean** |

P4-A per-row result (each row 4/4: Chromium/Firefox × `file`/`http`): S5-01 **4/4**, S5-02 **4/4**,
S5-03a **4/4**, S5-03b **4/4**, S5-04 **4/4**, S5-04b **4/4**, S5-04c **4/4**, S5-05 **4/4**, S5-06
**4/4**. No row was skipped or weakened.

The full matrix count includes the 36 P4-A rows and all prior-phase suites; it is not a substitute for
the individual P1/P2/P3 runs above, which were reproduced separately.

---

## 3. Negative control (byte-exact pre-P4-A app)

The control file was extracted from blob `511778be...` (204,972 LF bytes) and its git-blob identity was
re-verified before and after the run. The observed classification was exactly the handoff Addendum B
classification:

| Row | Chromium file | Chromium http | Firefox file | Firefox http | Classification |
| --- | --- | --- | --- | --- | --- |
| S5-01 | FAIL | FAIL | FAIL | FAIL | Discriminator — no versioned document envelope |
| S5-02 | PASS | PASS | PASS | PASS | Pre-green round-trip lock — legacy importer already preserved id/name/cells |
| S5-03a | PASS | PASS | PASS | PASS | Lock — legacy import already worked |
| S5-03b | PASS | PASS | PASS | PASS | Lock — workspace import already worked |
| S5-04 | FAIL | FAIL | FAIL | FAIL | Discriminator — format/version guards absent |
| S5-04b | FAIL | FAIL | FAIL | FAIL | Discriminator — no notebook-id collision repair |
| S5-04c | FAIL | FAIL | FAIL | FAIL | Discriminator — no `activeId` remap; duplicate active tabs |
| S5-05 | FAIL | FAIL | FAIL | FAIL | Discriminator — running count not nulled; no committed-only proof |
| S5-06 | PASS | PASS | PASS | PASS | Lock — import limits already enforced |

Observed totals: **20 failed / 16 passed**. The five non-vacuous discriminators fail on every
browser/origin combination; the four locks pass on every combination. No row was weakened, skipped or
made conditional.

---

## 4. Independent mutant evidence

Seven mutants were created only as `%TEMP%` copies of the candidate app and run through `NB_APP_PATH`
(Chromium + Firefox, all `file`/`http` rows). The repository app was re-verified as blob `0286321...`
afterwards.

| Mutant | Change | Failed rows | Result |
| --- | --- | --- | --- |
| (a) | Drop `formatVersion` from `buildNotebookDocument` | S5-01 4/4 and S5-02 4/4 | Caught — 8 failed / 28 passed |
| (b) | Drop the `notebookDocumentError` result (force `envelopeError = null`) | S5-04 4/4 | Caught — 4 failed / 32 passed |
| (c) | Always regenerate the imported notebook id (`if (true)`) | S5-02 4/4 and S5-04b 4/4 | Caught — 8 failed / 28 passed |
| (d) | Drop collision dedupe (`if (false)`) | S5-04b 4/4 and S5-04c 4/4 | Caught — 8 failed / 28 passed |
| (e) | Drop the `activeId` old→new remap block | S5-04c 4/4 | Caught — 4 failed / 32 passed |
| (f) | Drop the running-cell `executionCount` nulling | S5-05 4/4 | Caught — 4 failed / 32 passed |
| (g) | Write to `np_notebook_state` inside `exportJson` | S5-05 4/4 | Caught — 4 failed / 32 passed |

No mutant survived. Mutant (a) initially ran at the default 10-worker count and produced 15 failures:
the 8 intended S5-01/S5-02 failures plus 7 unrelated `ERR_NAME_NOT_RESOLVED` CDN boot failures in
rows that do not exercise the builder. The clean rerun at `--workers=4` produced exactly the 8
intended failures; this is an environment boot-budget flake under excess parallelism, not an
application signal, and it is recorded rather than counted as a pass. The committed P4-A matrix at the
same default worker count was green 36/36.

---

## 5. Contract and test-integrity review

### 5.1 Authorized prior-test updates

`git diff --name-only b2883f5..HEAD -- tests` lists only the new P4-A spec and the three authorized
files. No other prior-phase test changed.

| File | Delta | Review result |
| --- | --- | --- |
| `tests/phase3-f-static-guards.spec.js` (S4-33) | Live app SHA-256/blob/byte/CRLF/line computation replaced by the frozen Phase 3 literals `511778be5308db66320b0b2dc98784a6daf71412`, `1976EFE2B6F1625FD05450479855C2720FDE7A3C99C80EC76893F0E9CD4371D6`, `210,242`, `5,270`, `5,271`; unused `createHash` import removed. | Authorized handoff §12.3 re-anchor. The test still asserts the frozen identity literals, the record's exact identity and `Gate G3`/`7399ffe` anchors, the trust-model Phase 3 markers and the exact `Gate G3 was declared by the independent auditor` sentence, the decision's `Gate G3: DECLARED` plus identity, and the Phase 3 handoff sections. P3-F is 6/6. The live-app identity guard is deferred to P4-F S5-29, as authorized; this is a recorded residual, not a hidden weakening. |
| `tests/phase2-security.spec.js` (S2-07) | One exact top-level key set changes from `['cells','id','name']` to `['cells','format','formatVersion','id','name']`. | Exactly the documented §3.1 document schema. The per-cell `PERSISTED_KEYS` assertion and the transient-key absence checks are unchanged; no cell field was added. |
| `tests/phase2-qa-strengthening.spec.js` (two rows) | The same exact top-level key-set update in two places. | Same contract; per-cell and transient checks unchanged. |
| `tests/phase4-a-format.spec.js` | New P4-A spec (431 lines). | New file; no prior assertion touched. No `.only`, `.skip`, `fixme` or fixed sleep; `trackErrors(...).expectNone()` on every row. |

No assertion was weakened: the three P2 updates add the two documented envelope fields to an exact
key-set comparison, and S4-33 still pins the exact frozen Phase 3 identity and every
record/trust/decision/G3 anchor. The live identity deferral is explicit and authorized.

### 5.2 Envelope and import semantics (read adversarially)

`notebookDocumentError` (app 4728–4743) implements the §3.1 contract:

- neither `format` nor `formatVersion` present → legacy accepted;
- `formatVersion` present without `format` → rejected;
- `format` present and not `notebook-studio` → rejected;
- `format` present without `formatVersion` → rejected;
- `formatVersion` present but not the integer `1` → rejected. The check is
  `typeof v === 'number' && isFinite(v) && Math.floor(v) === v && v >= 1 && v <= 1`, so `2`, `0`,
  `'1'`, `1.5`, `null`, `NaN`/non-numbers are rejected.

The check runs for `.nb`/`.json` only, before `normalizeNotebookRaw` and before any workspace mutation
(app 4792–4795). `.ipynb` envelope/validation remains P4-B scope. Import limits remain after the
envelope check and before any apply. Both import entry points (`#fileInput` and the native-open path)
return before `applyImportedNotebooks` when `parseNotebookDocument` returns `ok: false`; a rejected
single document cannot reach state mutation. Workspace-shaped documents with some invalid entries
remain the documented repair path (valid tabs import, invalid entries dropped and reported), not an
atomic-failure path.

`buildNotebookDocument` (app 4875–4887) is the single shape used by `exportJson`, the `.nb` fallback
and native save (`persistedNotebookJson`). Object literal order is fixed as
`format, formatVersion, id, name, cells`; cells go through `toPersistedCell` in the fixed order
`id,type,language,content,executionCount`. `JSON.stringify(..., null, 2)` is the same on both paths. An
independent probe confirmed the raw `.nb` and `.json` downloads are byte-equal and both key orders are
exact, and a first-export → fresh-context import → re-export round trip is raw-byte-equal (386/386
bytes in the probe) with the same top-level and per-cell key order.

`applyImportedNotebooks` (app 4670–4721) seeds a `Set` from open notebook ids, preserves a non-empty
string id when it does not collide, regenerates a colliding id with `uid()`, records one
collision-repair message, adds the new id to the set before pushing, and remaps `result.activeId`
through `idRemap` before resolving the active tab. A collision always creates a new tab; it never
replaces, merges or overwrites an existing notebook. Cell ids keep the existing per-notebook
unique/regenerate rule. An independent probe of a duplicate-id workspace confirmed both tabs survive,
the repaired tab is active, and one repair is logged; no merge/overwrite occurred.

Exports read `cell.outputModel` (committed only) and `executionCount`; they never read the live output
DOM or pending stream text. `runCell` clears `outputModel` and sets `__runState = 'running'` at run
start; `buildNotebookDocument` withholds a running cell's `executionCount` (sets it to `null`). Exports
call only `syncActiveEditorsToModel()` and `downloadFile`; they do not call `saveState()`. The
byte-identical storage assertion in S5-05 and mutant (g) confirm no export writes storage or the
document envelope into `np_notebook_state`.

### 5.3 Additional probes beyond the committed rows

These probes were run against the committed app in temporary browser contexts; they are not committed
tests and did not modify the application.

| Probe | Observed behavior |
| --- | --- |
| `format` present, `formatVersion` missing | Rejected: `notebook format is missing formatVersion`; tab count unchanged |
| `formatVersion` present, `format` missing | Rejected: `notebook has a formatVersion but no format`; tab count unchanged |
| `formatVersion: 1.5` and `formatVersion: null` | Rejected: `Unsupported notebook formatVersion: 1.5` / `null`; tab count unchanged |
| Empty `cells: []` with a valid envelope | Accepted as a 0-cell notebook tab; no crash |
| Legacy document carrying a foreign `format` field | Rejected: `Unsupported notebook format: legacy-other`; tab count unchanged (reserved field, per §3.1) |
| `.nb` vs `.json` raw bytes; key order | Byte-equal (true); both exact `format,formatVersion,id,name,cells` and per-cell `id,type,language,content,executionCount` |
| Round trip first export → fresh context import → re-export | Raw bytes equal; key order preserved |
| Workspace with two notebooks sharing one id and `activeId` pointing at it | Both tabs import; one id preserved, one regenerated; active is the last regenerated duplicate; one repair logged; no merge/overwrite |
| Duplicate cell ids across two notebooks in one workspace | Both notebooks import; switching tabs shows the correct content; not a P4-A merge |
| Successful run `[1]`, then failed run `[!]`, then JSON export | Export keeps `executionCount: 1`, the new failing source and no output (see AUD-P4A-03) |

---

## 6. Findings

### AUD-P4A-01 — Envelope rejection coverage omits missing-half and fractional-version cases (Low, test coverage)

The committed S5-04 cases cover `formatVersion: 2`, `'1'`, `0`, `format: 'other'` and non-array
`cells` (spec 236–245), but they do not directly assert the two missing-half cases (`format` without
`formatVersion`, `formatVersion` without `format`) or a fractional version such as `1.5`. The
implementation rejects all of them correctly (app 4728–4743; independent probe above), and mutant (a)
indirectly exercises the missing-version branch through the S5-02 re-import rejection, but a future
regression specific to the missing-format or fractional branch would not fail a committed P4-A row.

Evidence: `tests/phase4-a-format.spec.js` 236–245; app `notebookDocumentError` 4728–4743; independent
probe results in §5.3. Recommendation: add the missing-half and `1.5` cases to S5-04. Non-blocking;
no application defect.

### AUD-P4A-02 — `.nb`/`.json` and round-trip equality are structural, not byte-exact (Informational, test strength)

S5-01 asserts `parsedJson` deep-equals `parsedNb` and checks key order, and S5-02 compares parsed
documents with `toEqual`; neither asserts raw download bytes or re-export byte order. The committed
behavior is correct — an independent probe found `.nb` and `.json` byte-identical and a first-export →
import → re-export raw-equal — but a whitespace/indentation or key-order regression that still parses
to the same object would survive S5-01/S5-02. The handoff §5.2 says the `.nb` and `.json` payloads are
identical and §3.1 says field order is part of the round-trip contract.

Evidence: spec 113–136 and 141–182; independent raw-byte probe in §5.3. Recommendation: assert
`nb.bytes === json.bytes` in S5-01 and `second.bytes === first.bytes` in S5-02. Non-blocking; no
application defect today.

### AUD-P4A-03 — A failed run exports the previous committed count while exporting no output (Informational, semantic edge)

`buildNotebookDocument` nulls `executionCount` only when `__runState === 'running'` (app 4881–4884).
After a successful run (`[1]`) followed by a failed run (`[!]`) on the same cell, `commitRun` leaves the
previous `executionCount` in place (app 3296–3316) while the failed run's error output is held in
`outputModel` and is not part of the P4-A document. An independent probe therefore exported
`executionCount: 1` with the new failing source and no output. This is consistent with P4-A's explicit
scope (Addendum A covers running cells only) and with the pre-existing failure semantics, but it is the
same “count without a committed exported output” concern Addendum A addresses for running cells. P4-B
(outputs) and/or P4-E (failure UX) should decide the failed-run count/output contract and add a row.

Evidence: app `buildNotebookDocument` 4881–4884, `commitRun` 3296–3316; independent probe in §5.3. No
P4-A row is invalidated; no merge or state mutation is involved. Non-blocking.

### AUD-P4A-04 — Duplicate notebook ids inside one imported workspace make `activeId` last-wins (Informational, edge/coverage)

For a single colliding notebook (S5-04c) the remap is correct. If one workspace document contains two
or more notebooks with the same id and `activeId` points at that id, `idRemap[collided]` is overwritten
by each regeneration, so `result.activeId` follows the last regenerated duplicate. An independent probe
with two `id: 'dup'` notebooks imported both tabs (`first.nb`, `second.nb`), logged one repair and made
the second active. Both notebooks survive and nothing is merged or overwritten, but the active-target
choice is order-dependent and is not covered by a row. Recommendation: define and test the intended
target (first occurrence, declared occurrence, or documented last-wins), or record the behavior as
accepted. Non-blocking.

---

## 7. QA/QC closure review (QA-P4A-01..04)

The amended QA report (`docs/audit/Notebook_Studio_Phase4A_QAQC.md`, addendum) is independently
confirmed. All four findings are correctly closed on the remediated build:

| QA finding | Status | Independent evidence |
| --- | --- | --- |
| QA-P4A-01 (Low — S5-05 did not prove byte-identical storage) | **CLOSED** | S5-05 now captures `np_notebook_state` after the edit's autosave settles and asserts strict string equality before/after the JSON and HTML exports (spec 361–386). Mutant (g), which writes storage during `exportJson`, fails S5-05 4/4. |
| QA-P4A-02 (Low — repair assertions weaker than the rows) | **CLOSED** | S5-02 captures the error count before the clean round trip and asserts it unchanged (spec 166 and 176); S5-04b asserts exactly `errBefore + 1` (spec 304). Mutant (d), which drops collision dedupe, fails S5-04b 4/4 (and S5-04c 4/4). |
| QA-P4A-03 (Informational — `__runState` wording) | **CLOSED as documentation** | Record §1.3/§1.9 now states exports read committed output and that the builder reads transient `__runState` only to withhold a running cell's count per Addendum A. Handoff §5.1's broad “never read `__runState`” sentence remains as a wording residual; Addendum A and the record control. No behavior changed. |
| QA-P4A-04 (Informational — workspace `activeId` after collision) | **CLOSED** | `applyImportedNotebooks` records `idRemap[collided] = nb.id` and remaps `result.activeId` before resolving the active notebook (app 4677–4693). S5-04c keeps the repaired `imported-w2.nb` active; mutant (e), which removes only the remap block, fails S5-04c 4/4. |

QA did not report AUD-P4A-01..04 above. They are test-strength/edge observations: none is an
application defect in the P4-A contract, none changes the P4-A verdict, and none is a reason to
withhold approval. QA's residual list (live identity deferred to P4-F S5-29; running-cell last
committed output not retained; unknown/missing languages default to `python`; `.ipynb`/Markdown/HTML
remain P4-B/P4-C/P4-E; Studio Bus v2 key remains P4-D) is accurate and unchanged.

---

## 8. Gate G4 status

**Gate G4: NOT DECLARED.**

P4-A contributes evidence only for the G4 clauses:

- “format fixture round trips preserve all documented fields” — S5-01/S5-02, with the documented
  legacy/collision/repair qualifications;
- “export fidelity and safe snapshots” — S5-01/S5-05 for the committed-only JSON/`.nb` snapshot and
  the no-storage-write proof;
- the no-regression/frozen-file portion — full matrix, P1/P2/P3, rollback and static guards.

The remaining G4 clauses are not implemented or evidenced by P4-A:

- **P4-B** — Jupyter nbformat 4.4 schema validation, outputs, language metadata and explicit polyglot
  limitations;
- **P4-C** — adaptive Markdown fences and exact code-text extraction;
- **P4-D** — Studio Bus v2 and at-most-once cross-studio delivery;
- **P4-E** — failure/retry UX and HTML reopen safety;
- **P4-F** — live-app static identity guard, final documentation and final evidence package.

G4 is declared only by the independent auditor after all P4-A..P4-F batches and the full Gate G4
evidence exist. This report is a P4-A decision, not a Gate G4 declaration.

---

## 9. Repository state and deliverable

- HEAD `a8d068a9581a01063ab2094b1311b72dcd9b9c40`; app blob `0286321...`; SHA-256
  `E0D6B02D...`; 213,241 bytes / 5,338 CRLF / 5,339 lines, re-verified after all runs and mutants.
- Pre-P4 control blob `511778be...` re-verified before and after the control run.
- Working tree clean before this report; the only change made by this review is this report,
  committed alone with the message
  `Audit (independent): Phase 4 P4-A decision and G4 evidence status`.
- No app, test, handoff, record, cycle-log, prior-report or fixture file was modified; nothing was
  pushed, merged, reset, cleaned, stashed or switched.

**P4-A: PASS (approved with non-blocking findings AUD-P4A-01..04). Gate G4: NOT DECLARED.**

---

## Addendum (2026-12-04) — AUD-P4A-01/02 closure on `3b90452`

**Amended P4-A decision: PASS. Gate G4: NOT DECLARED.** The coder remediated the two actionable
findings from §6; AUD-P4A-03 and AUD-P4A-04 remain documented Informational items, not defects. I
reviewed commit `3b90452d8ed9225234882a829cdb3dc865387910` ("Phase 4 P4-A auditor remediation: envelope
cases and byte-exact export equality (AUD-P4A-01/02)") on top of `c863676` (this decision), `a8d068a`
(QA closure) and `2648694`. `git show --stat 3b90452` changes exactly three files: the P4-A spec, the
implementation record and the cycle log. `git diff 2648694..HEAD -- scripts/notebook-studio.html` is
empty; the app is still blob `0286321bc7c0511a4fbd7c3a714ec0fa935a1a88`, SHA-256
`E0D6B02D956CCCBA104DB9AF376AEF81065045AEC0676FB148D3186063F0CBFF`, 213,241 bytes / 5,338 CRLF /
5,339 lines. The working tree was clean at the start and end.

### A1. Remediation diff review

`tests/phase4-a-format.spec.js` gains exactly 8 lines, all within S5-01/S5-04:

- S5-01 now asserts `expect(nb.bytes).toBe(json.bytes)` in addition to the existing structural
  deep-equality and key-order checks (`format`, `formatVersion`, `id`, `name`, `cells`; per-cell
  `id,type,language,content,executionCount`). This directly enforces the handoff §5.2 “`.nb` and
  `.json` payloads are identical” wording.
- S5-04 now also imports a document with `format` but no `formatVersion`, a `formatVersion` but no
  `format`, and `formatVersion` `1.5`, `null` and `true`; each case asserts the exact rejection message
  and the existing tab/cell-count-unchanged atomicity check.

The record’s new §1.10 closes AUD-P4A-01/02, records AUD-P4A-03 as a P4-B/P4-E semantic and records
AUD-P4A-04 as a P4-A edge note; the cycle log records the same remediation and its evidence. No app,
prior test, handoff, QA report, prior audit report or fixture changed.

### A2. Independently reproduced closure evidence

| Check | Result |
| --- | --- |
| Targeted S5-01 + S5-04 | **8/8 passed** (`S5-01` 4/4, `S5-04` 4/4; 4 Chromium, 4 Firefox; 4 `file`, 4 `http`) |
| P4-A matrix | **36/36** (18 Chromium, 18 Firefox; 18 `file`, 18 `http`; 9 rows × 4) |
| Negative control, byte-exact pre-P4 app (`511778be...`) | **20 failed / 16 passed** — S5-01/04/04b/04c/05 fail 4/4; S5-02/03a/03b/06 pass 4/4 |
| Rollback | **2/2** |
| Test list | **556 tests in 13 files** |
| Inline syntax / spec parse / diff check | **OK (170,052 chars)** / **OK** / **clean** |
| App identity after all work | blobs/SHA/bytes/CRLF/lines unchanged from §1 |

Negative-control per-row classification is unchanged from §3: S5-01 FAIL 4/4, S5-04 FAIL 4/4 (now with
the five added cases), S5-04b/c/05 FAIL 4/4, S5-02/03a/03b/06 PASS 4/4; 20 failed / 16 passed total.

### A3. Independent mutants for the new assertions

All mutants were `%TEMP%` copies run through `NB_APP_PATH`; the repository app was re-verified as
`0286321...` afterwards.

| Mutant | Change | Result |
| --- | --- | --- |
| Missing-version acceptance | `if (!hasVersion) return null;` in `notebookDocumentError` | **S5-04 fails 4/4** — the new missing-version case catches it |
| Fractional/range acceptance | remove the floor test and widen the range to `v < 1 || v > 2`, so `1.5` is accepted | **S5-04 fails 4/4** — the new fractional case catches it |
| Byte inequality | `persistedNotebookJson` uses `null, 4` indentation while `exportJson` uses `null, 2` | **S5-01 fails 4/4** — the new byte-equality assertion catches it |

A mutant that removes only `Math.floor(v) !== v` while keeping `v >= 1 && v <= 1` is behaviorally
equivalent (the 1..1 range already rejects 1.5), so it correctly does not fail S5-04; the range-widening
mutant above is the falsifying change for the fractional case. No mutant survived a behavior change.

### A4. Full-matrix note

The test-only remediation does not touch phase 1/phase 2b code or prior tests. I attempted the full
556-test matrix three times after the change at `--workers=4`; every attempt ran **all 36 P4-A rows
green**, but each had unrelated environment failures and is not counted as a pass:

- 550/556 — six `phase1-persistence` download-artifact `ENOENT` errors (Chromium/Firefox; not an
  assertion);
- 555/556 — one Firefox `phase2b-js-isolation` S3-11 prompt timeout (`[ ]` after 60 s);
- 552/556 — four Firefox `phase2b-js-isolation` failures from blocked `fonts.gstatic.com` CORS font
  loads.

No P4-A row failed in any attempt. The last clean full-matrix figure remains **556/556** at
`--workers=4` on the identical app blob from the `c863676` audit; the only committed difference since
that run is the 8 added spec lines and two documentation files. I record the flaked attempts rather
than treating them as green.

### A5. Findings status and record wording

- **AUD-P4A-01 (Low, envelope coverage): CLOSED.** The missing-half, fractional (`1.5`), `null` and
  `true` cases are committed and pass 4/4; the missing-version and fractional mutants above fail
  S5-04 4/4. The coverage gap in §6 is closed.
- **AUD-P4A-02 (Informational, byte exactness): CLOSED.** S5-01 now asserts raw `.nb`/`.json` byte
  equality 4/4; the indent mutant fails it 4/4. The structural/key-order assertions remain.
- **AUD-P4A-03 (Informational, failed-run count): remains documented.** Record §1.10 describes
  the P4-B/P4-E action (previous count retained; no output in the P4-A document). One wording
  imprecision remains: the parenthetical “(an empty output model)” should be read as “the P4-A
  document has no output fields”; the internal failed-run `outputModel` contains the error block
  (app 3303–3304). This does not affect the disposition or any test.
- **AUD-P4A-04 (Informational, duplicate notebook ids): remains documented.** Record §1.10 accurately
  states both tabs survive, ids are regenerated and `activeId` is last-wins with no merge/overwrite;
  this is unchanged from §6/AUD-P4A-04 and remains a P4-A edge note.

The QA closure remains valid: QA-P4A-01/02/04 are closed by the S5-05 storage proof, the S5-02/S5-04b
repair assertions and the S5-04c remap, and QA-P4A-03 is closed as documentation. No new application
change was made by the remediation.

### A6. Amended decision

**P4-A: PASS (amended; AUD-P4A-01 and AUD-P4A-02 CLOSED; AUD-P4A-03 and AUD-P4A-04 remain
Informational and documented). Gate G4: NOT DECLARED.** P4-B, P4-C, P4-D, P4-E and P4-F remain; this
addendum amends the P4-A decision only and is not a Gate G4 declaration.

**Commit:** the only repository change in this amendment is this decision document, committed alone as
`Audit (independent, amendment): Phase 4 P4-A AUD-P4A-01/02 closed`. No push, merge, reset, clean,
stash or switch.
