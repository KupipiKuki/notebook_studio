# Notebook Studio - Phase 4 P4-B independent QA/QC report

**Scope:** Jupyter nbformat 4.4 validation, committed outputs, polyglot metadata and
language-aware `.ipynb` import.

Reviewer: independent QA/QC (spawned reviewer; not the P4-B coder and not the Phase 4
auditor). Date: 2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
**`970bcbb42c7a1e26b1088c548a39133c7b2472c0`** ("Phase 4 P4-B pre-QA: nbformat rejection
coverage, PNG cap, attachment repair") on top of `e874cac` (P4-B) and `46ff10d` (P4-A
residual closure), baseline `b2883f5` (Phase 3 complete, Gate G3 declared). The working
tree was clean at the start and end of the review; the only repository change made by this
review is this report.

**P4-B QA/QC verdict: PASS (amended 2026-12-04; originally PASS WITH FINDINGS).** All six
original P4-B rows (S5-07..S5-12) and the additive S5-08b mid-run row pass on both browsers
and both origins, the byte-exact pre-P4-B control fails all 28 combinations, the clean full
committed matrix is 584/584, and no hostile content executes in the current application.
The seven original findings (QA-P4B-01..07) are closed by the remediation review in section
13; the two residuals QA-P4B-08/09 are closed by section 14, and QA-P4B-10 is informational
and noted there. The auditor's AUD-P4B-01/03 are closed by section 15; AUD-P4B-02/04 remain
noted. No open finding blocks the P4-B format/output/language evidence.

**Gate G4 is not declared by this report.** P4-B contributes Jupyter format, schema
validation, output-preservation and language/polyglot evidence only. P4-C..P4-F remain
unimplemented; declaration belongs to the independent auditor.

---

## 1. Reviewed submission and scope

- **Commit under review:** `970bcbb` plus its parent `e874cac`. `git diff 46ff10d..HEAD`
  touches exactly eight files: the app, the new P4-B spec, the new fixture and helper, the
  authorized QA-S2-03 prior-test update, the Phase 4 handoff, the implementation record and
  the cycle log.
- **Application scope reviewed:** `JUPYTER_NBFORMAT`/`JUPYTER_NBFORMAT_MINOR`/
  `JUPYTER_MAX_PNG_BYTES`; `jupyterSource`; `buildJupyterOutputs`; `buildJupyterNotebook`;
  `exportIpynb`; rewritten `parseIpynbCells`; `normalizeImportLanguage`;
  `importJupyterOutputs`; the `#fileInput` `.ipynb` call path; `applyImportedNotebooks`.
- **Test scope reviewed:** `tests/phase4-b-jupyter.spec.js` S5-07..S5-12,
  `tests/fixtures/nbformat-4.4.schema.json`, `tests/helpers/nbformat-validate.js`, and the
  QA-S2-03 `.ipynb` cell-shape update in `tests/phase2-qa-strengthening.spec.js`.
- **Authorized prior-test update reviewed:** QA-S2-03 only.
- **Explicitly out of scope / not implemented:** P4-C (Markdown fences), P4-D (Studio Bus
  v2), P4-E (failure UX / HTML reopen), P4-F (static guards / final package). None is
  claimed by this report.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md` section
  7 and Gate G4; `docs/remediation/Notebook_Studio_Phase4_Handoff.md` sections 3.2, 6 and
  12.3 item 2b; `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` section
  2; the P4-B cycle-log entries; the prior P4-A QA/audit reports.

---

## 2. Identity and no-unrelated-change verification

Independently derived from the working tree and from git, before and after all test and
mutant runs:

| Item | Value |
| --- | --- |
| HEAD | `970bcbb42c7a1e26b1088c548a39133c7b2472c0` |
| App git blob (`git hash-object --no-filters` and `HEAD:scripts/notebook-studio.html`) | `ea5e788920e55f055e2e7c13af5ea34cd91b932a` |
| App SHA-256 (CRLF working tree) | `02BA394B1CF4DA347347ADCFB9BC6102DB6420D2EAB81045D6AB2D58ADF6E20D` |
| Bytes | **224,879** |
| CRLF pairs / lines | **5,615 / 5,616** |
| Pre-P4-B control blob | `0286321bc7c0511a4fbd7c3a714ec0fa935a1a88` |
| Pre-P4-B control file (`%TEMP%\opencode\notebook-studio-pre-p4b.html`) | 207,903 LF bytes; blob re-verified after the control run |
| `git diff 0286321b HEAD:scripts/notebook-studio.html` | 5 hunks, **298 insertions / 21 deletions**, all in the Jupyter areas |

The five app hunks are: the three Jupyter constants (line 2109 area), the new
source/output/notebook builders (4262 area), `exportIpynb` using the builder (4447 area),
the import language/output helpers (4989 area), and the rewritten `parseIpynbCells` (5100
area). No other app hunk exists.

Explicit no-change checks (scoped diff plus source inspection):

- No storage key, workspace `schemaVersion`, storage envelope or recovery key changed; the
  only `schemaVersion` text in the diff is the existing clarifying comment.
- No `.nb`/JSON document builder, Markdown exporter/importer, HTML exporter, Studio Bus
  sender/receiver, P3-A generation guard, P3-B queue, run-all, teardown, SQL or timeout
  change.
- No persisted cell field was added or removed; `toPersistedCell` is untouched. The P4-B
  metadata lives only inside exported `.ipynb` JSON.
- No app test hook was added (`__nbTest`, `window.__p4*` or equivalent); none is referenced
  by the new spec.
- Import limits (5 MB text, 5,000 cells, NUL/binary, BOM, invalid JSON) are untouched; the
  `.ipynb` parser is reached only for `.ipynb` names.
- The pre-P4-B control file and the repository app blob were re-verified after the control
  run and after all mutants; neither drifted.

---

## 3. Method

1. Read the complete `46ff10d..HEAD` app/test diff, the binding handoff rows, the
   implementation record and the P4-B cycle-log entries; read the surrounding export,
   renderer, import and storage call sites, not just the changed lines.
2. Ran every browser suite sequentially, never concurrently: P4-B matrix, byte-exact
   negative control, P1, P2-A, P3-F, P4-A, the full matrix at `--workers=4`, P4-B
   `--repeat-each=5`, rollback, `--list`, inline syntax, spec/helper parse and
   `git diff --check`.
3. Re-fetched the official `jupyter/nbformat` v5.10.4 schema and compared bytes. Audited
   the helper's keyword coverage and exercised it with independent valid and invalid
   notebooks (not only the committed fixtures).
4. Built eight independent mutants as `%TEMP%` copies (never the working tree), ran the
   full P4-B spec against each through `NB_APP_PATH`, and re-verified the repository app
   blob afterwards.
5. Ran independent Chromium probes for the behaviours the committed rows do not isolate:
   fractional/foreign execution counts, decoded-PNG-cap boundaries, non-canonical base64,
   atomic rejection after a valid first cell, unknown per-cell language fallback, markdown
   attachments, hostile `text/plain`, and mid-run `.ipynb` export.

---

## 4. Schema pin and validator

### 4.1 Pin

| Item | Value |
| --- | --- |
| Fixture | `tests/fixtures/nbformat-4.4.schema.json` |
| Bytes | **15,703** |
| SHA-256 | `DDDF3BFF4C0BD42BD467117321D72BCEDDB8DE7361B0CC9581BD8318E9B4D3C8` |
| Source | `jupyter/nbformat` tag `v5.10.4`, `nbformat/v4/nbformat.v4.4.schema.json` |
| Independent fetch | same 15,703 bytes and same SHA-256; byte-for-byte identical to the vendored file |

### 4.2 Helper keyword claim

The helper's stated draft-04 assertion-keyword set is accurate for the vendored schema:
`$ref`, `type`, `enum`, `oneOf`, `not`, `required`, `properties`, `additionalProperties`,
`patternProperties`, `items`, `uniqueItems`, `minimum`, `maximum`, `pattern`. The helper
also implements `anyOf`/`allOf` (unused by this schema). `$schema`, `description` and
`definitions` are structural/annotation keywords. The `"format"` text at schema line 122
is a **property name** in raw-cell metadata, not the JSON-Schema `format` keyword, so
there is no unhandled assertion keyword. `minItems` is not used by this schema.

### 4.3 Non-vacuity (independent fixtures)

The helper was run directly against my own documents, not only the committed five:

| Case | Result |
| --- | --- |
| Valid control (markdown + code + stream) | accepted, 0 errors |
| `nbformat: 3` | rejected (`below minimum 4`) |
| missing `nbformat` | rejected (`missing required "nbformat"`) |
| `nbformat: 4.5` | rejected (expected integer) |
| markdown cell with `outputs` | rejected (cell `oneOf` matched 0) |
| markdown cell with `execution_count` | rejected (cell `oneOf` matched 0) |
| code cell without `outputs` | rejected (cell `oneOf` matched 0) |
| code cell without `execution_count` | rejected (cell `oneOf` matched 0) |
| code `outputs: {}` | rejected (cell `oneOf` matched 0) |
| bad `output_type` | rejected (output `oneOf` matched 0) |
| bogus `cell_type` | rejected (cell `oneOf` matched 0) |
| missing `metadata.language_info.name` | rejected (`missing required "name"`) |
| negative `execution_count` | rejected (cell `oneOf` matched 0) |
| extra top-level / markdown property | rejected (`unexpected property` / `oneOf`) |
| non-string `source`, non-object cell | rejected |
| extra `toString`/`constructor` property under `additionalProperties: false` | **incorrectly accepted** (finding QA-P4B-06) |

The committed S5-07 negative set is narrower than this independent set (it omits missing
`nbformat`, code-without-outputs, bad `output_type` and missing `language_info.name`), but
the helper is demonstrably non-vacuous on all of them. This is a coverage observation, not
a gate failure.

### 4.4 Validator implementation defect

`tests/helpers/nbformat-validate.js` checks extra properties with `if (key in props)
continue;` (line 109) and required properties with `key in value` (line 102). `props` is a
normal object, so keys inherited from `Object.prototype` (`toString`, `constructor`,
`__proto__`) are treated as declared. A markdown cell carrying `toString: "x"` or
`constructor: "y"` therefore passes a schema whose `additionalProperties` is `false`. This
is a test-only helper, not shipped, and app exports never emit such keys; it is nevertheless
a soundness gap in the schema-validation evidence.

---

## 5. Adversarial semantics review

**Export shape.** `buildJupyterNotebook` emits `nbformat: 4`, `nbformat_minor: 4`.
Markdown cells are exactly `{cell_type, metadata, source}`; code cells are
`{cell_type, metadata, source, execution_count, outputs}` with a real array. Source is the
split-on-newline array with exact content (CRLF is preserved inside the lines). Cell
metadata is `notebook_studio = {language, cellId}`. Single-language Python/JavaScript
notebooks get matching `language_info`/`kernelspec`; mixed-language and markdown-only
notebooks omit both and declare `notebook_studio.polyglot`/`languages`. No raw preview
HTML/CSS is emitted.

**Output mapping.** Only `outputModel.blocks` is read. Consecutive stdout/stderr lines
become `stream` outputs with a trailing `\n`; non-stream lines become `execute_result`
`text/plain` (the display-only `Out: ` prefix is stripped); formatted/raw become
`display_data` `text/plain`; code-cell markdown output is flattened to its source text;
tables become TSV `text/plain`; plots become `display_data` `image/png` with raw base64;
HTML/CSS previews become the explicit `HTML/CSS preview omitted...` note. The S5-08 export
contains no `data:image/png` data URL, `outputModel` or `lastExecutionTime`.

**Import.** `nbformat !== 4` is rejected before any cell is built; missing/non-array
`cells` is rejected by the caller; unsupported cell types, unreadable source and bad
objects fail the whole import. Language precedence is per-cell
`metadata.notebook_studio.language` -> `language_info.name` -> `kernelspec.language` ->
`python`; markdown is markdown, raw becomes markdown with a repair, unknown values get a
repair. `cellId` is preserved when it is a unique non-empty string; duplicates are
regenerated. Supported streams and `text/plain` import into the transient output model;
PNG is accepted only as a base64-shaped string within the encoded cap; HTML/markdown/JSON
MIME, unknown MIME, unknown output types and errors are ignored with repairs; attachments
produce a repair note. A valid first cell followed by a bad cell leaves the tab count and
active notebook unchanged (verified independently).

**Hostile content.** In the current app, `text/plain` becomes a `formatted` block rendered
through DOM `textContent`; `text/html`/`application/javascript` are not imported; a plot is
only created for a PNG data URI and the renderer re-tests the URI. An independent
`<img src=x onerror=...>` payload inside `text/plain` produced no image and no top-window
execution. The current app is safe. The committed hostile fixture and the two surviving
mutants show the *test* is not sufficient to prove this for all embedding regressions
(findings QA-P4B-04/05).

**Atomicity.** `parseIpynbCells` builds a fresh notebook locally and returns an error before
`applyImportedNotebooks`; `uid()` counter advances are internal. A probe importing
`[valid code, bogus cell_type]` left tab count 1 and the active `welcome.nb` unchanged, with
the explicit `cell 1 has unsupported cell_type "bogus"` error. nbformat 3 with a non-empty
valid cell likewise left the workspace unchanged.

---

## 6. Test evidence

All browser suites were run sequentially with `--workers=4`.

| Check | Command | Result |
| --- | --- | --- |
| P4-B matrix | `npx playwright test tests/phase4-b-jupyter.spec.js --project=chromium --project=firefox --workers=4` | **24/24 passed** (12 Chromium, 12 Firefox; 12 `file://`, 12 `http://`; 6 rows x 4 combinations) |
| Negative control | same spec with `NB_APP_PATH=%TEMP%\opencode\notebook-studio-pre-p4b.html` | **0/24 passed, 24/24 failed** (12/12 per browser, 12/12 per origin; all six rows fail on all four combinations) |
| P1 import + persistence | `npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --project=chromium --project=firefox --workers=4` | **232/232 passed** (116 Chromium, 116 Firefox; 116 `file`, 116 `http`) |
| P2-A security + strengthening | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --workers=4` | **82/82 passed** (41 Chromium, 41 Firefox; 40 `file`, 40 `http`, 2 static) |
| P3-F static guards | `npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --workers=4` | **6/6 passed** (3 Chromium, 3 Firefox; 6 static) |
| P4-A regression | `npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --workers=4` | **36/36 passed** (18 Chromium, 18 Firefox; 18 `file`, 18 `http`) |
| Full committed matrix | `npx playwright test --project=chromium --project=firefox --workers=4` | **580/580 passed** (290 Chromium, 290 Firefox; 284 `file`, 284 `http`, 12 static) in 6.3 min |
| Stability | `npx playwright test tests/phase4-b-jupyter.spec.js --project=chromium --project=firefox --repeat-each=5 --workers=4` | **120/120 passed** (60 Chromium, 60 Firefox; 60 `file`, 60 `http`) |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --workers=4` | **2/2 passed** (1 Chromium, 1 Firefox; baseline HTTP) |
| Test list | `npx playwright test --list` | **580 tests in 14 files** |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK (181,681 chars)** |
| Spec/helper parse | `node --check` on the P4-B spec, helper and QA-S2-03 spec | **OK** |
| Whitespace | `git diff --check` | **clean** |

**Per-row P4-B matrix:** S5-07 4/4, S5-08 4/4, S5-09 4/4, S5-10 4/4, S5-11 4/4, S5-12
4/4.

The first full-matrix attempt was 579/580: the only failure was S5-12 Firefox `@http`, and
it was not an assertion failure. `trackErrors` collected transient Google-Fonts
`Cross-Origin Request Blocked` / `ERR_NAME_NOT_RESOLVED` console noise from the CDN. A
clean rerun, with no code change, was 580/580. This is the same class of external-CDN boot
noise documented in prior phase reports; it is environmental, not a P4-B defect.

### 6.1 Negative-control detail

| Row | Chromium file | Chromium http | Firefox file | Firefox http | First observed failure |
| --- | --- | --- | --- | --- | --- |
| S5-07 | FAIL | FAIL | FAIL | FAIL | exported doc schema errors (`markdown` cell with `outputs`/`execution_count`) |
| S5-08 | FAIL | FAIL | FAIL | FAIL | exported doc schema errors, no preserved outputs |
| S5-09 | FAIL | FAIL | FAIL | FAIL | mixed notebook still emits Python `language_info`/`kernelspec` |
| S5-10 | FAIL | FAIL | FAIL | FAIL | per-cell JavaScript imported as Python |
| S5-11 | FAIL | FAIL | FAIL | FAIL | first export is schema-invalid |
| S5-12 | FAIL | FAIL | FAIL | FAIL | no imported `SAFE` output / no PNG |

Each row failed 4/4; total 24/24 failed. The control file was byte-exact blob
`0286321b...` (207,903 LF bytes) and was re-verified after the run.

---

## 7. Independent mutants

Each mutant was a `%TEMP%` copy of the candidate app, run through `NB_APP_PATH` against the
full P4-B spec (24 tests). The repository app blob was re-verified after the mutant work.
Mutants b and e were rerun after a transient CDN-noise run; the table reports the clean
runs.

| Mutant | Change | Expected catch | Observed failed rows | Result |
| --- | --- | --- | --- | --- |
| a | always emit Python `language_info`/`kernelspec` | S5-09 | S5-09 4/4 | **caught** |
| b | put `outputs`/`execution_count` on markdown cells | S5-07 / S5-11 | S5-07 4/4, S5-11 4/4 | **caught** |
| c | drop all output preservation (`buildJupyterOutputs` returns `[]`) | S5-08 / S5-11 | S5-08 4/4, S5-11 0 | **caught by S5-08**; S5-11 is comparative and did not fail |
| d | ignore per-cell `metadata.notebook_studio.language` | S5-10 / S5-11 | S5-10 4/4, S5-11 4/4 | **caught** |
| e | accept `text/html` and render it in an iframe `srcdoc` | S5-12 | none, 24/24 passed | **SURVIVOR** |
| f | accept any `image/png` string (remove base64/size guard) | S5-12 | none, 24/24 passed | **SURVIVOR** |
| g | remove the `nbformat !== 4` rejection | S5-10 | S5-10 4/4 | **caught** |
| h | always generate a new cell id (drop `cellId` preservation) | S5-10 / S5-11 | S5-10 4/4, S5-11 4/4 | **caught** |

**Mutant e evidence.** The mutation created an iframe whose `srcdoc` is the imported
`text/html`. An independent Chromium probe after importing
`<script>window.__pwned=1;</script>` observed three frames (main, app JS sandbox, mutant
iframe) with `[null, null, 1]` `window.__pwned` values: the script executed in the child
frame while the top window stayed `null`. S5-12 still passed because it checks only the
top-window `__pwned`, `.output-line` contents and `.cell-output img` count; it does not
inspect child frames or iframes. The current app does not accept `text/html`, so this is a
test-strength gap, not a current production defect.

**Mutant f evidence.** With only an invalid `image/png` (`not-base64!!`) imported, the
current app logs one repair (`errorsAfter: 1`); mutant f logs none (`errorsAfter: 0`) and
creates no image, while S5-12 still passes because its hostile document also contains an
invalid PNG, `application/javascript`, an `error` output and a valid PNG, and it asserts only
`errorCount >= before + 1` and one rendered image. The export builder later drops the
invalid plot URI, so the observable export is the same. The test does not isolate the
invalid/oversized PNG rejection promised by the record.

Mutant c confirms that S5-11 alone cannot detect output loss: it compares two exports that
are both already lossy. S5-08 covers the loss, so the matrix still catches the regression,
but the comparative round-trip row should not be cited as independent output-preservation
coverage.

---

## 8. Authorized prior-test update

`git diff 46ff10d..HEAD -- tests/phase2-qa-strengthening.spec.js` changes only QA-S2-03's
`.ipynb` check:

- markdown cells now assert exactly `cell_type, metadata, source`;
- code cells assert exactly
  `cell_type, execution_count, metadata, outputs, source` and
  `Array.isArray(outputs) === true`;
- the subsequent `outputModel`, `lastExecutionTime` and `isEditingMd` absence checks are
  unchanged.

This is exactly handoff section 12.3 item 2b. No other prior-phase test changed:
`git diff --name-status 46ff10d..HEAD` lists only the P4-B app/spec/helper/fixture, the
authorized QA-S2-03 file, and the three documentation files. P2-A passes 82/82 including
this row.

---

## 9. Findings

### QA-P4B-01 - Low - non-integer / non-code `execution_count` can make an export invalid

**Evidence.** A foreign `.ipynb` code cell with `execution_count: 1.5` imports with prompt
`[1.5]`; the subsequent `.ipynb` export contains `execution_count: 1.5` and the vendored
schema reports `$.cells[0]: oneOf matched 0 schemas` (code cell requires an integer or
null). A markdown cell with `execution_count: 7` imports with prompt `[7]`; its export
correctly stays `{cell_type, metadata, source}`, but the transient markdown cell carries and
displays a run count. The import check at app line 5126 is `finite && >= 0`; it does not
require an integer or restrict the field to code cells. The export at line 4413 re-emits the
value.

**Impact.** A malformed or unusual foreign notebook (or a future internal producer using a
fractional count) yields a schema-invalid export. Markdown/raw cells can show a stale run
prompt. Normal app-generated counts are integers, so the committed rows are unaffected.

**Recommendation.** Require `Number.isInteger` for imported `execution_count`, and set it
only for `cell_type === 'code'` (or normalize markdown/raw to null).

### QA-P4B-02 - Low - the "decoded 2 MiB" PNG cap is an encoded-length approximation

**Evidence.** `JUPYTER_MAX_PNG_BYTES` is 2,097,152, but line 5048 computes
`ceil(bytes * 4 / 3) + 4` and line 5049 checks only the base64 character set and that length.
The app accepts a base64 string of 2,796,204 characters decoding to **2,097,153 bytes** (one
byte over the cap), and accepts non-canonical strings `AAAAA` and `AAAA=` (both five
characters, decoded to 3 bytes by a tolerant decoder). A 2 MiB + 100 byte payload is
rejected. No decode (or PNG signature check) occurs. The implementation record section 2.3
says the cap "is enforced against the decoded 2 MiB limit"; that is not what the code does.
The theoretical overshoot is at most a few bytes because the encoded length still bounds the
payload, so there is no large-memory bypass.

**Impact.** The documented decoded-size and "strict base64" claims are inaccurate; invalid
base64 can live transiently in `outputModel` and be re-exported if it matches the export
regex. The renderer's data-URI test limits what is displayed. No execution or large
allocation results.

**Recommendation.** Decode (or compute exact decoded length and validate padding/mod-4) and
enforce `<= 2 MiB` on the decoded bytes; add boundary tests at 2 MiB, 2 MiB + 1 and a
non-canonical string.

### QA-P4B-03 - Low - a mid-run `.ipynb` can carry a stale `execution_count`

**Evidence.** Independent probe: run a 6-second JavaScript cell to commit count 1, start it
again so the prompt is `[*]`, then export. The `.ipynb` contains
`execution_count: 1` with `outputs: []`, while the JSON export from the same state contains
`executionCount: null`. `buildNotebookDocument` explicitly nulls the count when
`cell.__runState === 'running'` (app line 5160); `buildJupyterNotebook` has no equivalent
guard and reads `cell.executionCount` (line 4413). S5-05 covers JSON/HTML only; no P4-B row
exports `.ipynb` mid-run.

**Impact.** A running cell's Jupyter snapshot can claim an execution that has no committed
output, inconsistent with the `.nb`/JSON snapshot rule and with the plan's "prevent stale or
running cells from yielding inconsistent snapshots" bullet. The schema remains valid.

**Recommendation.** Null the `.ipynb` `execution_count` when the cell is running (or build
the export from the same persisted snapshot), and add a mid-run `.ipynb` assertion.

### QA-P4B-04 - Low - S5-12 does not isolate invalid/oversized PNG rejection

**Evidence.** Mutant f removes the base64/size guard; S5-12 still passes 24/24. With only an
invalid PNG, the current app logs a repair (`errorsAfter: 1`), mutant f logs none
(`errorsAfter: 0`), and both render zero images and export no PNG. S5-12's document also
contains other repaired outputs, and its assertion is `errorCount >= before + 1`, so the
missing invalid-PNG repair is invisible. The handoff/implementation record also list an
"oversized" PNG fixture; the committed S5-12 document has only `not-base64!!` and no
oversized case.

**Impact.** A future regression that silently imports invalid or oversized PNGs (or drops
the repair) would not be caught by S5-12, even though the handoff claims that coverage.

**Recommendation.** Add exact repair assertions for invalid and oversized PNG, assert the
invalid output is absent from the transient model/export, and include an over-cap fixture.

### QA-P4B-05 - Low - S5-12 cannot see hostile HTML executing in a child frame

**Evidence.** Mutant e accepts `text/html` and renders it through an iframe
`srcdoc`; S5-12 still passes 24/24. The independent probe observed the payload
`<script>window.__pwned=1;</script>` executing in the mutant iframe
(`window.__pwned === 1` in the child frame), while the top window stayed `null`; the
mutant's output lines were still `['SAFE']` and the image count was unchanged. S5-12 only
checks top-window `window.__pwned`, `.cell-output .output-line` text and the number of
`img` elements; it does not reject iframes/child frames or inspect their execution.

**Impact.** A regression that embeds imported HTML in an iframe (or uses an event-handler
payload instead of an inert `<script>` inserted via `innerHTML`) can execute active content
without failing the committed hostile-output row. The current app is safe because it ignores
`text/html`; the gap is in the test, not the current implementation.

**Recommendation.** Assert that no iframe/frame is created by import, inspect all child
frames for execution, and add a payload that executes through an event handler as well as
the current `<script>` fixture.

### QA-P4B-06 - Low (test helper) - prototype-named properties bypass `additionalProperties: false`

**Evidence.** The validator's `if (key in props) continue;` (helper line 109) treats
inherited `Object.prototype` names as declared properties. A schema-valid notebook plus
`toString: "x"` or `constructor: "y"` on a markdown cell is accepted with zero errors, even
though the official schema's `additionalProperties: false` rejects it. The app's export
builder cannot emit such keys, so this does not change the normal export result.

**Impact.** The offline validator can falsely accept an adversarial or malformed document;
this weakens schema evidence if the helper is later used to validate foreign fixtures.

**Recommendation.** Use `Object.prototype.hasOwnProperty.call(props, key)` and own-property
checks for required keys; add `toString`/`constructor` negative fixtures.

### QA-P4B-07 - Informational - unknown per-cell language repair names the wrong fallback

**Evidence.** In a notebook declaring `language_info.name: javascript`, two cells with
`metadata.notebook_studio.language: ruby` import correctly as JavaScript (probe exported
languages `['javascript', 'javascript']`), but the repair text is
`unknown language "ruby" - python` (app line 5114), because it always says Python even when
the actual fallback is the notebook language.

**Impact.** Misleading import diagnostics only; cell language and export are correct.

**Recommendation.** Name the resolved fallback language, or use a neutral
`unknown language ... - using notebook default` message.

---

## 10. Residuals and limitations

- P4-C..P4-F remain unimplemented; Gate G4 is not declared.
- Jupyter output support is text/PNG only by design: tables flatten to TSV, code-cell
  markdown output flattens to text, HTML/CSS previews become a note, foreign
  `text/html`/`text/markdown`/JSON MIME and errors are ignored with repairs.
- Foreign markdown attachments are not imported; they produce a repair note.
- Cell identity uses `metadata.notebook_studio.cellId`, not nbformat 4.5 cell ids.
- Single-language notebooks in languages other than Python/JavaScript omit
  `language_info`/`kernelspec` by design; export is always 4.4, while import accepts a
  minor version below 4 (e.g. the existing 4.2 fixture).
- The committed S5-07 negative set is narrower than the independent schema fixtures; the
  helper remains demonstrably non-vacuous, but missing `nbformat`, code-without-outputs,
  bad `output_type` and missing `language_info.name` are not pinned by that row.
- S5-11 is a comparative round trip; mutant c showed it does not independently detect
  output loss. S5-08 covers that property.
- Real Pyodide/matplotlib and real sql.js remain outside the matrix (labeled API-boundary
  doubles).
- A transient Google-Fonts CDN console failure caused the first full-matrix attempt to be
  579/580; the clean rerun was 580/580. No assertion or app-code change was involved.
- P4-A AUD-P4A-03 (failed-run count semantics) is unchanged and remains documented for
  P4-E.

---

## 11. Gate G4 and verdict

**Gate G4 is not declared.** P4-B supplies Jupyter evidence for the G4 clauses "format
fixture round trips preserve all documented fields" and "Jupyter validation passes with
documented polyglot limitations": all six rows pass on both browsers/origins, the vendored
official 4.4 schema validates the normal exports, supported text/PNG outputs and language
metadata round-trip, and the byte-exact pre-P4-B control fails the new contract on every
combination. The cross-studio, failure-UX, HTML-reopen and final-guard portions of G4
belong to P4-C..P4-F and the independent auditor.

**P4-B QA/QC verdict: PASS WITH FINDINGS (non-blocking).** The implementation satisfies
the committed P4-B contract on the normal path, with no hostile execution in the current
app, no partial-state mutation on rejection, no regression in P1/P2-A/P3-F/P4-A, and a
580/580 full matrix. The findings are edge robustness, documentation accuracy and test
strength; none blocks the P4-B evidence or the start of P4-C.

---

## 12. Committed artifact

This review adds exactly one file:

`docs/audit/Notebook_Studio_Phase4B_QAQC.md`

Commit: `QA/QC (independent): Phase 4 P4-B Jupyter report` on branch `wp/phase1`. No app,
test, fixture, handoff, implementation-record, cycle-log or prior audit file was modified;
nothing was pushed, merged, reset, cleaned, stashed or switched.

---

## 13. Addendum 2026-12-04 - QA-P4B-01..07 remediation closure

### 13.1 Submission and identity

Review of `aabfedd` ("Phase 4 P4-B QA remediation: counts, PNG decode, mid-run snapshot,
hostile tests (QA-P4B-01..07)") on top of `1d8cc59` (the original report), `970bcbb` and
`e874cac`. Working tree clean at the start and end; this addendum modifies only this report.

| Item | Value |
| --- | --- |
| HEAD | `aabfeddabf9894265dac946c08882191dd0303ac` |
| App git blob | `975febf024b698228ee5119c5e536c3f08d4e6ac` |
| App SHA-256 (CRLF working tree) | `C25876FB0584EBD618BE5F72580DCE9D6D13A655343A0872F3D0DF9EB5AF74F0` |
| Bytes / CRLF / lines | **225,453 / 5,625 / 5,626** |
| `git diff 1d8cc59..HEAD` | 5 files, 114 insertions / 19 deletions; app 4 hunks, **16/6**, all P4-B fixes |
| Prior audit files changed | none (`git diff 1d8cc59..HEAD -- docs/audit` empty) |
| Record §2.10 | present; matches the `.ipynb` remediation scope below |

The app diff is confined to four P4-B areas: the running-cell `execution_count` guard in
`buildJupyterNotebook`, the canonical/decoded PNG validation in `importJupyterOutputs`, the
unknown-language repair order/message, and the code-only integer count check in
`parseIpynbCells`. No storage key, `schemaVersion`, `.nb`/JSON builder, HTML/Markdown
export, Studio Bus, P3 lifecycle or persisted cell field changed.

### 13.2 Verification runs

All browser suites were run sequentially with `--workers=4`.

| Check | Result |
| --- | --- |
| P4-B matrix | **28/28 passed** (14 Chromium, 14 Firefox; 14 `file`, 14 `http`; S5-07..S5-12 + S5-08b) |
| Targeted rows | S5-07 **4/4**, S5-08b **4/4**, S5-10 **4/4**, S5-12 **4/4** |
| Negative control (`0286321b...`, byte-exact P4-A app) | **0/28 passed, 28/28 failed** (14/14 per browser, 14/14 per origin; every row fails 4/4) |
| P1 import + persistence | **232/232** (116 Chromium, 116 Firefox; 116 `file`, 116 `http`) |
| P2-A security + strengthening | **82/82** (41/41; 40 `file`, 40 `http`, 2 static) |
| P3-F static guards | **6/6** (3/3; static) |
| P4-A regression | **36/36** (18/18; 18/18) |
| Full committed matrix | **584/584 passed** (292 Chromium, 292 Firefox; 286 `file`, 286 `http`, 12 static) on the clean rerun, 6.4 min |
| Stability | **140/140 passed** (`--repeat-each=5`; 70/70; 70 `file`, 70 `http`) |
| Rollback | **2/2 passed** (1 Chromium, 1 Firefox) |
| `--list` | **584 tests in 14 files** |
| Inline syntax | **OK (182,255 chars)** |
| Spec/helper parse | **OK** (`node --check` on the P4-B spec and helper) |
| `git diff --check` | **clean** |

The first full-matrix attempt was 580/584: four Firefox P4-A rows collected transient
Google-Fonts CORS/no-DNS console errors in `trackErrors` (S5-02 and S5-04c, `file` and
`http`); no assertion failed. The clean rerun, with no code change, was 584/584. This is the
same external-CDN noise seen in the original review, not a P4-B defect.

### 13.3 Finding closure

| Finding | Status | Evidence |
| --- | --- | --- |
| QA-P4B-01 counts | **Closed for the `.ipynb` path** | Fractional code `1.5` and markdown `7` import with prompt `[ ]`; `.ipynb` export counts `[null, null]`, JSON counts `[null, null]`, zero schema errors. S5-10 4/4. |
| QA-P4B-02 PNG decode | **Closed** | Exact 2 MiB (2,097,152 bytes) accepted; 2 MiB + 1 rejected (1 error); +100 rejected; `AAAAA` and `AAAA=` rejected; `atob`-decoded length checked. |
| QA-P4B-03 mid-run snapshot | **Closed** | New S5-08b 4/4: pending run exports `execution_count: null` and `outputs: []`; guard present in `buildJupyterNotebook`. |
| QA-P4B-04 invalid PNG test | **Closed for the named survivor** | Mutant accepting any `image/png` now fails S5-12 4/4. S5-12 asserts two `image/png ignored` repairs. |
| QA-P4B-05 hostile HTML test | **Closed for the active-iframe survivor** | Mutant importing `text/html` and rendering it in an iframe now fails S5-12 4/4; S5-12 asserts no output iframe. |
| QA-P4B-06 validator own-property | **Closed** | `toString`/`constructor` root and cell extras are rejected by the helper; S5-07 adds both fixtures; reverting to `in` fails S5-07 4/4. |
| QA-P4B-07 repair message | **Closed** | Per-cell unknown `ruby` with JavaScript notebook falls back to `javascript`; repair log reads `unknown language "ruby" — javascript`. |

Record §2.10 matches the implemented `.ipynb` behaviour: code-only integer counts,
canonical/decoded PNG, null running count, two-PNG-repair/no-iframe S5-12, own-property
validator and actual-fallback repair text. The `.nb` residual below is outside that
sentence's `.ipynb` import scope.

### 13.4 Mutants rebuilt against the final app

Each mutant was a `%TEMP%` copy run through `NB_APP_PATH`; the repository app blob was
re-verified afterwards (`975febf0...` / `C25876FB...`).

| Mutant | Expected | Observed | Result |
| --- | --- | --- | --- |
| e: accept `text/html` and render it in an iframe (`srcdoc`) | S5-12 | S5-12 **4/4 fail**; other rows pass | **caught** (original active-iframe survivor closed) |
| e-weaker: accept `text/html` into an html block only | S5-12 | 28/28 passed; restore path uses the HTML placeholder, no iframe or execution | safe placeholder; see QA-P4B-10 |
| f: accept any `image/png` string | S5-12 | S5-12 **4/4 fail** | **caught** |
| i: remove the integer count check | S5-10 | S5-10 **4/4 fail** | **caught** |
| r: remove the `__runState` guard in `buildJupyterNotebook` | S5-08b | S5-08b **4/4 fail** | **caught** |
| v: revert validator own-property checks to `in` | S5-07 | S5-07 **4/4 fail** (temp helper copy) | **caught** |
| g: keep canonical/length checks but remove the decoded-2MiB check | S5-12 | S5-12 **4/4 pass** | **new test gap QA-P4B-09** |

The g mutant accepts a canonical 2,796,204-character base64 string decoding to 2,097,153
bytes (2 MiB + 1); the current app rejects it, but S5-12's "oversized" fixture is
`'A'.repeat(2,796,211)`, whose length mod 4 is 3 and which is rejected by the canonical
length check before the decoded-size branch. The app fix is correct; the committed test does
not pin the decoded-cap branch.

### 13.5 New residual observations (non-blocking)

- **QA-P4B-08 (Low, export hardening):** the `.ipynb` import path is now integer/code-only,
  but a `.nb`/legacy document with `executionCount: 1.5` still imports through
  `normalizeCellRaw`'s finite/non-negative rule and exports as `.ipynb`
  `execution_count: 1.5`; the vendored schema reports `$.cells[0]: oneOf matched 0 schemas`.
  Recommendation: apply the integer guard in `buildJupyterNotebook` (or normalize `.nb`
  counts) so every export remains schema-valid regardless of the input path.
- **QA-P4B-09 (Low, test strength):** S5-12's oversized fixture does not exercise the
  decoded 2 MiB branch; a canonical 2 MiB + 1 payload is the missing boundary, and the
  decoded-cap-only mutant g survives 4/4. Recommendation: generate the fixture with
  `Buffer.alloc(2 * 1024 * 1024 + 1).toString('base64')` and assert its specific
  `image/png ignored` repair.
- **QA-P4B-10 (Informational, test scope):** a weaker HTML mutant that only imports
  `text/html` into an html block (no renderer change) passes S5-12 because the restore path
  uses the "HTML preview not restored" placeholder; it creates no iframe and executes
  nothing. This is not the original active-iframe survivor. If the contract requires
  `text/html` to be ignored rather than placeholder-imported, S5-12 needs an explicit
  no-html-block/repair assertion.

None of these residuals affects the normal-path P4-B schema/output/language evidence; the
two application/test-strength items are recommended for the next P4-B touch.

### 13.6 Amended verdict

**P4-B QA/QC verdict: PASS (amended).** QA-P4B-01..07 are verified closed as scoped against
final app blob `975febf0...`; the original PASS WITH FINDINGS is superseded. The new
QA-P4B-08/09 residuals are non-blocking and do not reopen the seven findings. Gate G4
remains undeclared; P4-B contributes only the Jupyter format/validation/output/language
evidence, and P4-C..P4-F remain.

### 13.7 Committed artifact

This addendum modifies only `docs/audit/Notebook_Studio_Phase4B_QAQC.md`. No app, test,
fixture, handoff, record, cycle-log or prior audit file was changed; nothing was pushed,
merged, reset, cleaned, stashed or switched.

---

## 14. Addendum 2026-12-04 - QA-P4B-08/09 closure, QA-P4B-10 noted

### 14.1 Submission and identity

Review of `004b07f` ("Phase 4 P4-B QA closure residuals: integer counts, decoded-cap PNG
fixture (QA-P4B-08/09/10)") on top of `54ca0f4` (the QA-P4B-01..07 closure), `aabfedd` and
`1d8cc59`. Working tree clean at the start and end; this addendum modifies only this report.

| Item | Value |
| --- | --- |
| HEAD | `004b07f166ed621ee93f61d654afd2c8f362c896` |
| App git blob | `6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2` |
| App SHA-256 (CRLF working tree) | `CCA99E921A69EB7265F877C917F2100C160BCE2C29368124377AA2F50F1ED520` |
| Bytes / CRLF / lines | **225,932 / 5,632 / 5,633** |
| `git diff 54ca0f4..HEAD` | 4 files, 60 insertions / 10 deletions; app **3 hunks, 10/3**, count normalization only |
| Prior audit files changed | none (`git diff 54ca0f4..HEAD -- docs/audit` empty) |
| Record §2.11 | present; wording matches the implementation below |

The app diff changes only `normalizeCellRaw`, `toPersistedCell` and `buildJupyterNotebook`:
each now requires a finite non-negative integer `executionCount`, otherwise null. No other
app area changed. The test diff adds the legacy fractional-`.nb` fixture and replaces the
S5-12 oversized string with canonical base64 of 2 MiB + 1.

### 14.2 Targeted verification

| Check | Result |
| --- | --- |
| P4-B matrix | **28/28 passed** (14 Chromium, 14 Firefox; 14 `file`, 14 `http`) |
| S5-10 | **4/4** |
| S5-12 | **4/4** |
| Negative control (`0286321b...`) | **0/28 passed, 28/28 failed** (14/14 per browser, 14/14 per origin) |
| P1 import + persistence | **232/232** (116/116; 116/116) |
| P2-A | **82/82** (41/41; 40 `file`, 40 `http`, 2 static) |
| P3-F | **6/6** |
| P4-A | **36/36** |
| Phase 2-B | **66/66** |
| Phase 3-B..E | **132/132** |
| Rollback | **2/2** |
| Stability (`--repeat-each=5`, P4-B) | **140/140** at `--workers=4` |
| `--list` | **584 tests in 14 files** |
| Inline syntax | **OK (182,734 chars)** |
| Spec/helper parse / `git diff --check` | **OK / clean** |

The complete current-build evidence is **584/584 when the suites are run in the groups
above** (232 + 82 + 6 + 36 + 28 + 66 + 132 + 2 = 584). A clean single-run **584/584** was
recorded for the previous app `975febf0`. Single-run attempts on this build were affected
only by external CDN/boot noise: one run was 583/584 (Firefox `page.goto` timeout in
`N08`, no assertion), and another 576/584 (Google-Fonts CORS console errors in Firefox,
again no assertion); no P4-B assertion failed. The grouped current-build runs above are
clean.

### 14.3 QA-P4B-08 closure: legacy fractional counts

Independent Chromium probe on the final app: import a `.nb` document containing
`executionCount: 1.5`, then export all three shapes.

| Observation | Result |
| --- | --- |
| Cell prompt | `[ ]` |
| JSON export `cells[0].executionCount` | `null` |
| `.nb` download `cells[0].executionCount` | `null` |
| `.ipynb` export `cells[0].execution_count` | `null` |
| nbformat 4.4 schema errors | `[]` |

**QA-P4B-08 is CLOSED.** The normalization applies on `.nb` import, persistence/`.nb`
serialization and the Jupyter builder, so the fractional count cannot reach any exported
document even through a legacy input path.

### 14.4 QA-P4B-09 closure: decoded-cap PNG fixture

S5-12 now uses:

```js
const oversized = 'A'.repeat(Math.ceil((2 * 1024 * 1024 + 1) / 3) * 4);
```

- length: **2,796,204** characters; `length % 4 === 0` (canonical);
- decoded length: **2,097,153** bytes = 2 MiB + 1;
- the previous fixture was 2,796,211 characters (`mod 4 === 3`) and was rejected by the
  length/format check before the decoded-size branch.

Independent mutant rebuilt from the final app with only the decoded-byte check removed
(canonical/length checks retained):

| Check | Result |
| --- | --- |
| S5-12 against decoded-cap mutant | **4/4 failed** (Chromium file/http, Firefox file/http) |
| Repository app blob after mutant | `6b8e5258...` / `CCA99E92...` re-verified |
| Current app exact 2 MiB+1 | rejected with one `image/png ignored` repair |

**QA-P4B-09 is CLOSED.** The test now exercises the decoded-size branch rather than the
canonical/length branch.

### 14.5 QA-P4B-10 noted

The current `importJupyterOutputs` accepts only `text/plain` and a validated `image/png`;
`text/html` is not turned into an output block. S5-12 passes 4/4 with no output iframe and
no top-window execution. The earlier weaker import-only mutant would only reach the restore
placeholder (no iframe, no execution), so the strict "ignored" behavior is the implemented
one. This remains informational, with no action required for P4-B.

### 14.6 Record and artifact

Record §2.11 states: integer-only counts at normalization/persistence/Jupyter; canonical
2 MiB+1 S5-12 fixture; import-only `text/html` ignored entirely. Those claims match the
current code and test diff. No prior audit report was modified.

**P4-B QA/QC verdict remains PASS.** QA-P4B-08 and QA-P4B-09 are closed; QA-P4B-10 is
informational and noted. QA-P4B-01..07 remain closed as recorded in section 13. Gate G4 is
still not declared; P4-B contributes only the Jupyter format/validation/output/language
evidence, and P4-C..P4-F remain.

This addendum modifies only `docs/audit/Notebook_Studio_Phase4B_QAQC.md`. No app, test,
fixture, handoff, record, cycle-log or prior audit file was changed; nothing was pushed,
merged, reset, cleaned, stashed or switched.

---

## 15. Addendum 2026-12-04 - AUD-P4B-01/03 closure

### 15.1 Submission and identity

Review of `e7b1383` ("Phase 4 P4-B auditor remediation: CSS preview and broader schema
negatives (AUD-P4B-01/03)") on top of `8167247` (the auditor decision) and `8a0d00c`. The
app is unchanged:

| Item | Value |
| --- | --- |
| HEAD | `e7b1383743e42e7d96c8a73c19d5059728e9ca8d` |
| App git blob | `6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2` |
| App SHA-256 (CRLF working tree) | `CCA99E921A69EB7265F877C917F2100C160BCE2C29368124377AA2F50F1ED520` |
| `git diff 004b07f..HEAD -- scripts/notebook-studio.html` | empty |
| `git show --stat e7b1383` | 3 files: P4-B spec, implementation record, cycle log; no app |
| Prior audit reports changed | none; `git diff 8a0d00c..HEAD -- docs/audit` adds only the auditor decision |

The spec change adds a CSS cell plus its note assertion to S5-08 and adds missing
`nbformat`, code-without-outputs, bad `output_type`, missing `language_info.name` and
inherited-key fixtures to S5-07. No production behaviour changed.

### 15.2 Evidence

| Check | Result |
| --- | --- |
| P4-B matrix | **28/28 passed** (14 Chromium, 14 Firefox; 14 `file`, 14 `http`) |
| S5-07 | **4/4** |
| S5-08 (CSS + HTML note) | **4/4** |
| Negative control (`0286321b...`) | **0/28 passed, 28/28 failed** |
| Full matrix | **584/584 clean in the grouped suites on this identical app** (232 + 82 + 6 + 36 + 28 + 66 + 132 + 2); a clean single-run 584/584 exists on the earlier `975febf0` |
| Stability | prior **140/140** on this identical app (`6b8e5258...`) |
| Rollback | **2/2** current |
| `--list` | **584 tests in 14 files** |
| Inline syntax | **OK (182,734 chars)** |
| Spec/helper parse / `git diff --check` | **OK / clean** |

One P4-B rerun was 21/28 because Chromium collected `net::ERR_NAME_NOT_RESOLVED` console
errors from the CDN; the immediate clean rerun was **28/28**. This is environmental, not an
assertion or app failure.

### 15.3 AUD-P4B-01 closure: CSS preview branch

Independent mutant: from a `%TEMP%` copy of the final app, change only the export branch

```js
} else if (block.type === 'html' || block.type === 'css') {
```

to `} else if (block.type === 'html') {`, so the CSS preview emits no note. S5-08 then failed
**4/4** (Chromium file/http, Firefox file/http) at line 228:

```
Expected: {"kind":"text","text":"HTML/CSS preview omitted from .ipynb export (not portable)"}
Received: []
```

The repository app blob was re-verified afterwards (`6b8e5258...` / `CCA99E92...`).
**AUD-P4B-01 is CLOSED from QA's side.**

### 15.4 AUD-P4B-03 confirmation: broader schema negatives

Direct helper checks on the new S5-07 fixtures all reject:

| Fixture | Validator result |
| --- | --- |
| missing `nbformat` | `missing required "nbformat"` |
| code cell without `outputs` | cell `oneOf` matched 0 |
| bad `output_type` | output/cell `oneOf` matched 0 |
| `language_info` missing `name` | `missing required "name"` |

The inherited-key fixtures remain in S5-07; the earlier reverted-`in` validator mutant
(S5-07 4/4 fail) is unchanged by this commit because the helper was not modified.
**AUD-P4B-03 is CLOSED as a coverage item**; AUD-P4B-02 (failed-run semantics) and
AUD-P4B-04 (comparative round trip) remain documented notes for P4-E/coverage.

### 15.5 Record and verdict

Record §2.12 matches the diff: S5-08 runs and validates a CSS cell and asserts both HTML and
CSS notes; S5-07 adds the four schema negatives; AUD-P4B-01/03 are recorded closed and
AUD-P4B-02/04 noted. No prior audit report was modified.

**P4-B QA/QC verdict remains PASS.** The application is unchanged, the CSS-only branch-drop
mutant is now caught 4/4, the new schema negatives are non-vacuous, and no P4-B assertion
regressed. Gate G4 remains undeclared; P4-B contributes only the Jupyter
format/validation/output/language evidence, and P4-C..P4-F remain.

This addendum modifies only `docs/audit/Notebook_Studio_Phase4B_QAQC.md`. No app, test,
fixture, handoff, record, cycle-log or prior audit file was changed; nothing was pushed,
merged, reset, cleaned, stashed or switched.
