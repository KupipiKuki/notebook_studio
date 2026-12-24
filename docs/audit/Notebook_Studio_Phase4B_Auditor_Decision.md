# Notebook Studio — Phase 4 P4-B independent auditor decision (Jupyter nbformat 4.4 validation, outputs and polyglot metadata)

Auditor: independent (spawned reviewer; not the P4-B coder, QA/QC reviewer or prior-phase auditor). Date:
2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`8a0d00ccc59928f83f8578bbde0a33e06526a755` ("QA/QC (independent): Phase 4 P4-B QA-P4B-08/09/10
closure"), on top of `004b07f` (residual closure), `54ca0f4` (QA closure), `aabfedd` (QA remediation),
`1d8cc59` (QA report), `970bcbb`/`e874cac` (P4-B), and the P4-A baseline (`46ff10d`, app blob
`0286321b...`). The working tree was clean at the start and end of the audit; the only repository
change made by this review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §7 and Gate G4;
`docs/remediation/Notebook_Studio_Phase4_Handoff.md` §3.2, §6 and §12.3 item 2b;
`docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` §2 (including §2.10/§2.11);
`docs/audit/Notebook_Studio_Phase4B_QAQC.md` (including its 2026-12-04 addenda);
`docs/remediation/Notebook_Studio_Cycle_Log.md` P4-B entries; and the P4-A auditor decision for the
document/format and count precedent.

**P4-B decision: PASS (approved with non-blocking findings AUD-P4B-01..04).** The implementation
emits schema-valid nbformat 4.4 for the normal path, validates it offline against the byte-identical
official 4.4 schema, preserves supported text/PNG outputs and per-cell language/cell identity, uses an
explicit polyglot declaration instead of claiming Python equivalence, rejects incompatible nbformat
documents atomically, and never turns hostile MIME/output content into executable host content. No
application defect was found in the P4-B scope. AUD-P4B-01 is a test-coverage gap for the CSS preview
branch; the remaining findings are documented carried/test-strength observations.

**Gate G4: NOT DECLARED.** P4-B contributes the Jupyter format/validation/output/language evidence
only. P4-C (Markdown fences), P4-D (Studio Bus v2), P4-E (failure UX) and P4-F (static guards/final
package) remain unimplemented, and the declaration belongs to the independent auditor after the full
G4 evidence exists.

---

## 1. Reviewed submission and identity

| Item | Independently verified value |
| --- | --- |
| HEAD | `8a0d00ccc59928f83f8578bbde0a33e06526a755` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2` |
| App SHA-256 (CRLF working tree) | `CCA99E921A69EB7265F877C917F2100C160BCE2C29368124377AA2F50F1ED520` |
| Bytes | **225,932** |
| CRLF pairs | **5,632** |
| Lines | **5,633** |
| P4-A baseline | commit `46ff10d`, app blob `0286321bc7c0511a4fbd7c3a714ec0fa935a1a88` |
| Pre-P4-B control | `%TEMP%\opencode\notebook-studio-pre-p4b.html`, blob `0286321bc7c0511a4fbd7c3a714ec0fa935a1a88`, 207,903 LF bytes, `git hash-object --no-filters` verified |
| `git diff 46ff10d..HEAD -- scripts/notebook-studio.html` | 317 insertions / 23 deletions, confined to the Jupyter builder/importer and integer-count normalization |

The app diff contains only:

- `JUPYTER_NBFORMAT` / `JUPYTER_NBFORMAT_MINOR` / `JUPYTER_MAX_PNG_BYTES` constants next to the
  document-format constants.
- `jupyterSource`, `buildJupyterOutputs` and `buildJupyterNotebook`.
- `exportIpynb` using `buildJupyterNotebook`.
- `parseIpynbCells`, `normalizeImportLanguage` and `importJupyterOutputs`.
- Integer-only count normalization in `toPersistedCell` and `normalizeCellRaw` (the QA-P4B-08 fix;
  the legacy `.nb` fractional-count path now normalizes to `null`).

Explicit no-change checks (diff plus source inspection):

- No storage key, `STATE_KEY`, workspace `SCHEMA_VERSION`/`schemaVersion`, or storage envelope change.
- No change to the `.nb`/JSON document builder (apart from count normalization), Markdown export,
  HTML export, Studio Bus/receiver, P3-A generation/ownership, P3-B queue, run-all, teardown or
  SQL/timeout behavior.
- No new persisted cell field. `toPersistedCell` still emits only
  `id,type,language,content,executionCount`.
- No app test hook (`window.__*`, `data-test`, `NB_APP_PATH` branch or equivalent). The P4-B spec has no
  `.only`, `.skip`, `fixme` or fixed `waitForTimeout`.
- Import limits (5 MB, 5,000 cells, NUL/binary, invalid JSON) are unchanged.

The app blob was re-verified as `6b8e525...` after all browser runs and mutants; the control remained
`0286321...`; the working tree stayed clean.

---

## 2. Vendored schema and validator verification

### 2.1 Pin

| Item | Value |
| --- | --- |
| Fixture | `tests/fixtures/nbformat-4.4.schema.json` |
| Bytes | **15,703** |
| SHA-256 | `DDDF3BFF4C0BD42BD467117321D72BCEDDB8DE7361B0CC9581BD8318E9B4D3C8` |
| Source | `jupyter/nbformat` tag `v5.10.4`, path `nbformat/v4/nbformat.v4.4.schema.json` |
| Independent fetch | `https://raw.githubusercontent.com/jupyter/nbformat/v5.10.4/nbformat/v4/nbformat.v4.4.schema.json` returned **15,703 bytes** with the **same SHA-256**; byte-for-byte identical |

### 2.2 Keyword-subset claim

I enumerated every key in the vendored schema. The assertion keywords actually present are `$ref`,
`type`, `enum`, `oneOf`, `not`, `required`, `properties`, `additionalProperties`,
`patternProperties`, `items`, `uniqueItems`, `minimum`, `maximum` and `pattern`. The helper implements
all of them, plus `anyOf`/`allOf` (present in the helper, unused by the schema). `$schema`,
`description`, `title` and `definitions` are annotation/structural keys. The `"format"` key at schema
line 122 is a **property name** in raw-cell metadata, not the JSON-Schema `format` assertion, so there
is no unhandled assertion keyword. `minItems`, `minLength`, `maxLength`, `multipleOf`, `dependencies`
and exclusive bounds are not used by this schema.

### 2.3 Non-vacuity with independent fixtures

The helper was exercised directly with documents independent of the committed S5-07 fixture:

| Fixture | Result |
| --- | --- |
| Valid markdown + code + stream control | accepted (0 errors) |
| `nbformat: 3` | rejected (`below minimum 4`) |
| `nbformat: 4.5` | rejected (expected integer) |
| Missing `nbformat` | rejected (required-key failure) |
| Markdown cell with `outputs` | rejected (`oneOf` matched 0) |
| Markdown cell with `execution_count` | rejected (`oneOf` matched 0) |
| Code cell without `outputs` | rejected (`oneOf` matched 0) |
| Code cell without `execution_count` | rejected (`oneOf` matched 0) |
| Code cell `outputs: {}` | rejected (`oneOf` matched 0) |
| Bad `output_type` | rejected (`oneOf` matched 0) |
| Fractional `execution_count: 1.5` | rejected (`oneOf` matched 0) |
| Negative `execution_count: -1` | rejected (`oneOf` matched 0) |
| Root extra `toString` | rejected (`unexpected property "toString"`) |
| Cell extra `toString` / `constructor` | rejected (`oneOf` matched 0) |

This independently confirms the helper is non-vacuous and that the own-property fix (QA-P4B-06) is
effective. A temp copy of the helper reverted to `key in props` / `key in value` accepted the root and
cell `toString`/`constructor` candidates with zero errors, so the committed S5-07 negative fixtures
would fail on that reverted helper; that is the expected validator-mutant sensitivity.

---

## 3. Method and independently reproduced evidence

The P4-B matrix, control, stability and full matrix were run with `--workers=4`; the prior-phase
regressions were run without overlapping the P4-B suites, and the P4-A rerun was run solo. No P4-B
suite overlapped another suite. Mutants were `%TEMP%` copies run through `NB_APP_PATH`; the repository
app was never edited.

| Check | Command | Independently observed result |
| --- | --- | --- |
| P4-B matrix | `npx playwright test tests/phase4-b-jupyter.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **28/28 passed** — 14 Chromium, 14 Firefox; 14 `file://`, 14 `http://`; 7 rows × 4 combinations |
| Negative control | Same spec with `NB_APP_PATH=%TEMP%\opencode\notebook-studio-pre-p4b.html` | **28/28 failed** — every row fails on every browser/origin combination; 0 passed |
| P1 import + persistence | `npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --project=chromium --project=firefox --reporter=list` | **232/232** — 116 Chromium, 116 Firefox; 116 `file`, 116 `http` |
| P2-A security + strengthening | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --reporter=list` | **82/82** — 41 Chromium, 41 Firefox; 40 `file`, 40 `http`, 2 static |
| P3-F static guards | `npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --reporter=list` | **6/6** — 3 Chromium, 3 Firefox |
| P4-A regression | `npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --reporter=list` | **36/36** — 18 Chromium, 18 Firefox; 18 `file`, 18 `http` |
| Full committed matrix | `npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list` | **584/584** — 292 Chromium, 292 Firefox; 286 `file`, 286 `http`, 12 static; 6.4 min |
| Stability | `npx playwright test tests/phase4-b-jupyter.spec.js --project=chromium --project=firefox --repeat-each=5 --workers=4 --reporter=list` | **140/140** — 70 Chromium, 70 Firefox; 70 `file`, 70 `http` |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2/2** |
| Test list | `npx playwright test --list` | **584 tests in 14 files** |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK (182,734 chars)** |
| Spec/helper parse | `node --check tests/phase4-b-jupyter.spec.js`; `node --check tests/helpers/nbformat-validate.js` | **OK** |
| Whitespace | `git diff --check 46ff10d..HEAD` | **clean** |

P4-B per-row result (each row 4/4: Chromium/Firefox × `file`/`http`): S5-07 **4/4**, S5-08 **4/4**,
S5-08b **4/4**, S5-09 **4/4**, S5-10 **4/4**, S5-11 **4/4**, S5-12 **4/4**. No row was skipped or
weakened.

---

## 4. Negative control (byte-exact P4-A app)

The control file was extracted from blob `0286321...` (207,903 LF bytes) and its git-blob identity was
re-verified before and after the run.

| Row | Chromium file | Chromium http | Firefox file | Firefox http | Classification |
| --- | --- | --- | --- | --- | --- |
| S5-07 | FAIL | FAIL | FAIL | FAIL | No schema-valid Jupyter builder |
| S5-08 | FAIL | FAIL | FAIL | FAIL | No committed output mapping |
| S5-08b | FAIL | FAIL | FAIL | FAIL | No running-count guard in a Jupyter export |
| S5-09 | FAIL | FAIL | FAIL | FAIL | No per-cell/polyglot language metadata |
| S5-10 | FAIL | FAIL | FAIL | FAIL | No language-aware import / cellId preservation |
| S5-11 | FAIL | FAIL | FAIL | FAIL | No validating Jupyter round trip |
| S5-12 | FAIL | FAIL | FAIL | FAIL | No hostile-output import policy |

Observed totals: **28 failed / 0 passed**. Every row fails on every browser/origin combination; no
control row was weakened or skipped.

---

## 5. Independent mutants

Each app mutant was a `%TEMP%` copy of the candidate app run through `NB_APP_PATH` against the full
P4-B spec at `--workers=4`. The repository app was re-verified as `6b8e525...` afterwards.

| Mutant | Change | Failed rows (4 combinations each) | Result |
| --- | --- | --- | --- |
| 1 | Any single-language notebook gets Python metadata | S5-09 4/4 | Caught — 4 failed / 24 passed |
| 2 | Markdown cells emit `outputs: []` | S5-07 4/4 and S5-11 4/4 | Caught — 8 failed / 20 passed |
| 3 | Code cells emit `outputs: []` | S5-08 4/4 | Caught — 4 failed / 24 passed |
| 4 | Ignore per-cell `metadata.notebook_studio.language` | S5-10 4/4 and S5-11 4/4 | Caught — 8 failed / 20 passed |
| 5 | Accept any `image/png` string (drop validation) | S5-12 4/4 | Caught — 4 failed / 24 passed |
| 6 | Import `text/html` and render it in an iframe | S5-12 4/4 | Caught — 4 failed / 24 passed |
| 7 | Accept `nbformat: 3` | S5-10 4/4 | Caught — 4 failed / 24 passed |
| 8 | Drop imported `cellId` (always generate) | S5-10 4/4 and S5-11 4/4 | Caught — 8 failed / 20 passed |
| 9 | Remove the decoded 2 MiB PNG cap | S5-12 4/4 | Caught — 4 failed / 24 passed |
| 10 | Remove the running-cell count guard | S5-08b 4/4 | Caught — 4 failed / 24 passed |
| 11 | Revert validator own-property checks to `in` | S5-07 (direct fixture replay) | Caught by design — the `toString`/`constructor` S5-07 candidates are accepted by the reverted helper |
| 12 | Drop only the CSS-preview note branch | none | **Survivor** — 28/28 passed; see AUD-P4B-01 |

Mutant 12 was an extra audit mutant, not a coder/QA claim. It removes `block.type === 'css'` from the
note branch (`html` remains). The current app is correct: an independent CSS-cell probe exported the
required `HTML/CSS preview omitted from .ipynb export (not portable)` note. The survivor is a test
coverage gap because S5-08 exercises only an HTML preview cell.

---

## 6. Contract and test-integrity review

### 6.1 Authorized prior-test update

`git diff --name-only 46ff10d..HEAD -- tests` lists the new P4-B spec, the new helper and schema
fixture, and exactly one prior test file: `tests/phase2-qa-strengthening.spec.js`.

`QA-S2-03` changed only the `.ipynb` shape assertions:

- markdown cells now assert exactly `cell_type, metadata, source` (no `outputs`, no
  `execution_count`);
- code cells assert exactly `cell_type, execution_count, metadata, outputs, source` and
  `Array.isArray(c.outputs) === true`;
- the transient-field bans (`outputModel`, `lastExecutionTime`, `isEditingMd`) are unchanged;
- the seven-cell count assertion is unchanged.

This is exactly handoff §12.3 item 2b. No other prior test changed, and no assertion was weakened: the
old schema-invalid `outputs: []` assertion is replaced by the valid per-type shape with a real outputs
array.

### 6.2 Export semantics

`buildJupyterNotebook` emits `nbformat: 4`, `nbformat_minor: 4`, and:

- markdown cells: exactly `{ cell_type, metadata, source }`; no outputs/execution_count;
- code cells: `{ cell_type, metadata, source, execution_count, outputs }` with a real outputs array;
- per-cell `metadata.notebook_studio = { language, cellId }`;
- notebook metadata with `polyglot`/`languages`; `language_info`/`kernelspec` only for single-language
  Python or JavaScript, omitted for mixed, markdown-only and other single-language notebooks;
- no raw preview HTML/CSS and no `data:image/png` data URL in the document.

`buildJupyterOutputs` reads only `outputModel` (committed output): stdout/stderr lines become
`stream`; return/formatted/raw become `execute_result`/`display_data` `text/plain`; tables become TSV
`text/plain`; plots become `image/png` base64; HTML/CSS previews become the explicit note. A running
cell has no committed output and its count is withheld (`null`).

### 6.3 Import semantics

`parseIpynbCells` requires `nbformat === 4` before building cells; `raw` becomes markdown with a repair;
unknown cell types, unreadable source and bad cell objects reject the whole import. Language
precedence is per-cell `metadata.notebook_studio.language` → notebook `language_info.name` →
`kernelspec.language` → Python (alias normalization included); unknown values get a repair naming the
actual fallback. A non-empty unique `cellId` is preserved; duplicates/missing get a new id.
`execution_count` is accepted only for code cells and only as a non-negative integer. Supported
streams/`text/plain` become transient blocks; `image/png` is accepted only as canonical base64 within
the encoded cap **and** with a decoded length ≤ 2 MiB; HTML/markdown/JSON MIME, unknown output types,
errors and attachments are ignored with repairs. Import builds a fresh notebook and only calls
`applyImportedNotebooks` on success; a rejected document does not mutate the workspace.

Independent probes confirmed:

- a valid first cell followed by a bogus cell type leaves the tab count, cell count and active tab
  unchanged with the exact `cell 1 has unsupported cell_type "bogus"` error;
- `nbformat: 3` with a valid cell fails with `Unsupported Jupyter nbformat: 3` and no tab/cell change;
- a hostile `text/html` iframe payload is ignored, no iframe is created, no host execution occurs, and
  only the valid PNG renders;
- a CSS cell exports the explicit HTML/CSS note;
- a failed run after a committed run exports `execution_count: 1` with the error text as an
  `execute_result` (see AUD-P4B-02).

No partial mutation, count leakage outside the documented failed-run residual, or hostile-output
execution path was found in the current app.

---

## 7. Findings

### AUD-P4B-01 — S5-08 does not exercise the CSS-preview note branch (Low, test coverage)

S5-08 builds cells `js, py, sq, ht` only (spec 182–187); it asserts the HTML preview note but never
runs a CSS-language cell. The builder has a shared `html || css` note branch (app 4366), and an
independent CSS probe confirms the current app emits the correct note. A mutant that removes only the
CSS half of that branch passed the full P4-B spec **28/28**; therefore a future regression dropping
the CSS note would not fail a committed row. The app behavior is correct today; this is a test coverage
gap against handoff S5-08's “html/css preview → explicit text note”.

Recommendation: add a CSS-language cell to S5-08 (or an S5-08c) and assert its note. Non-blocking; no
application defect.

### AUD-P4B-02 — Failed-run Jupyter count/output semantics remain as documented for P4-E (Informational)

After a successful run (`[1]`) followed by a failed run (`[!]`) on the same cell, the `.ipynb` export
contains `execution_count: 1` and an `execute_result` whose `text/plain` is the error text (`BOOM`).
This is schema-valid, but the count belongs to the earlier successful run while the output belongs to
the failed run. `buildJupyterNotebook` withholds the count only for `__runState === 'running'`
(app 4421–4428); the failed-run count retention is the P4-A AUD-P4A-03 semantic already documented in
record §2.3 for P4-E. It is not a P4-B contract violation (S5-08b pins only the running state) and
involves no execution or state mutation. Informational, non-blocking; P4-E should settle failed-run
count/output presentation.

### AUD-P4B-03 — S5-07's committed negative set is narrower than the handoff/independent set (Informational, test coverage)

S5-07's invalid array covers `nbformat: 3`, `4.5`, bogus `cell_type`, markdown with `outputs`, code
with `outputs: {}` and the two inherited-key extras (spec 158–168). It does not directly include
missing `nbformat`, code without `outputs`, a bad `output_type`, or a missing `language_info.name`.
The helper is independently non-vacuous on all of them (see §2.3), and S5-10 rejects a missing
`nbformat` on import, so the schema evidence is sound; this is a coverage observation, not a gate
failure. Recommendation: add the missing candidates to the S5-07 negative array.

### AUD-P4B-04 — S5-11 is a comparative round trip, not an independent output-loss check (Informational, test strength)

S5-11 compares normalized first/second exports and byte-stability; a defect that drops the same output
on both generations could pass S5-11 by itself. S5-08 pins the normal output mapping, and the
independent mutants confirm output loss is caught there; this is the QA-identified test-strength
residual, not an application defect. No action is required for P4-B.

---

## 8. QA/QC closure review (QA-P4B-01..10)

The QA/QC report's amendments are independently consistent with the final app. Status:

| QA finding | Status | Independent evidence |
| --- | --- | --- |
| QA-P4B-01 non-integer/non-code counts | **CLOSED** | `.ipynb` code counts are integer-only; markdown/raw counts import as null; S5-10 fractional-count and legacy `.nb` assertions pass; schema validates the re-export. |
| QA-P4B-02 PNG decoded cap | **CLOSED** | Canonical/decoded validation and 2 MiB decoded cap present; S5-12 oversized boundary and mutant 9 catch removal. |
| QA-P4B-03 mid-run count | **CLOSED** | S5-08b 4/4: running export `execution_count: null`, `outputs: []`; mutant 10 fails it. |
| QA-P4B-04 invalid/oversized PNG test | **CLOSED** | S5-12 asserts two `image/png ignored` repairs; mutant 5 fails S5-12 4/4. |
| QA-P4B-05 hostile HTML test | **CLOSED** | S5-12 asserts no output iframe; mutant 6 (iframe render) fails 4/4. |
| QA-P4B-06 validator own-property | **CLOSED** | Committed helper rejects `toString`/`constructor`; reverted-helper replay accepts the S5-07 candidates. |
| QA-P4B-07 unknown-language message | **CLOSED** | Repair text uses the resolved fallback language; source inspection and S5-10 behavior agree. |
| QA-P4B-08 legacy fractional counts | **CLOSED** | `normalizeCellRaw`/`toPersistedCell` integer normalization; S5-10 legacy `.nb` fractional case exports null in JSON and `.ipynb`. |
| QA-P4B-09 decoded-cap fixture | **CLOSED** | S5-12 oversized canonical fixture decodes to 2,097,153 bytes; cap-removal mutant 9 fails. |
| QA-P4B-10 import-only HTML | **NOTED, not a defect** | Current app ignores `text/html`; a weaker html-block-only mutant reaches the restore placeholder with no iframe/execution. This matches QA's safe behavior note. |

No QA finding is reopened. AUD-P4B-01..04 above are new auditor observations; only AUD-P4B-01 is a
test-coverage gap, and the app behavior it leaves unpinned is currently correct.

---

## 9. Gate G4 status

**Gate G4: NOT DECLARED.**

P4-B contributes evidence only for the G4 clauses:

- “format fixture round trips preserve all documented fields” — S5-11 and the supported
  text/PNG/language/cellId round trip;
- “Jupyter validation passes with documented polyglot limitations” — S5-07 (vendored official 4.4
  schema, non-vacuous negative fixtures) and S5-09 (explicit polyglot metadata, no Python equivalence
  claim);
- “export fidelity and safe snapshots” — S5-08/S5-08b (committed outputs, null running count);
- the no-regression/frozen-file portion — full matrix, P1/P2/P3/P4-A, rollback and static guards.

The remaining G4 clauses are not implemented or evidenced by P4-B:

- **P4-C** — adaptive Markdown fences and exact code-text extraction;
- **P4-D** — Studio Bus v2 and at-most-once cross-studio delivery;
- **P4-E** — failure/retry UX and HTML reopen safety;
- **P4-F** — live-app static identity guard, final documentation and final evidence package.

G4 is declared only by the independent auditor after all P4-A..P4-F batches and the full Gate G4
evidence exist. This report is a P4-B decision, not a Gate G4 declaration.

---

## 10. Repository state and deliverable

- HEAD `8a0d00ccc59928f83f8578bbde0a33e06526a755`; app blob `6b8e525...`; SHA-256
  `CCA99E92...`; 225,932 bytes / 5,632 CRLF / 5,633 lines, re-verified after all runs and mutants.
- Pre-P4-B control blob `0286321...` re-verified before and after the control run.
- Working tree clean before this report; the only change made by this review is this report,
  committed alone with the message
  `Audit (independent): Phase 4 P4-B decision and G4 evidence status`.
- No app, test, fixture, handoff, record, cycle-log, QA report, prior report or prior fixture was
  modified; nothing was pushed, merged, reset, cleaned, stashed or switched.

**P4-B: PASS (approved with non-blocking findings AUD-P4B-01..04). Gate G4: NOT DECLARED.**

---

## Addendum (2026-12-04) — AUD-P4B-01/03 closure on `e7b1383`

**Amended P4-B decision: PASS. Gate G4: NOT DECLARED.** The coder remediated the two actionable
findings from §7. I reviewed commit `e7b1383743e42e7d96c8a73c19d5059728e9ca8d` ("Phase 4 P4-B auditor
remediation: CSS preview and broader schema negatives (AUD-P4B-01/03)") on top of `8167247` (this
decision), `8a0d00c`, `004b07f` and the P4-B implementation. `git show --stat e7b1383` changes exactly
three files: the P4-B spec, the implementation record and the cycle log. `git diff 004b07f..HEAD --
scripts/notebook-studio.html` is empty; the app is still blob
`6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2`, SHA-256
`CCA99E921A69EB7265F877C917F2100C160BCE2C29368124377AA2F50F1ED520`, 225,932 bytes / 5,632 CRLF /
5,633 lines. The working tree was clean at the start and end.

### A1. Remediation diff review

`tests/phase4-b-jupyter.spec.js` gains exactly 16 lines:

- **AUD-P4B-01:** S5-08 now includes a fifth CSS-language cell
  (`cell('cs', 'css', '.p4b { color: rgb(1, 2, 3); }')`), runs it, expects prompt `[5]`, and asserts
  that both the HTML cell and the CSS cell produce the explicit
  `HTML/CSS preview omitted from .ipynb export (not portable)` note. A CSS-only branch drop can no
  longer pass.
- **AUD-P4B-03:** S5-07 adds a code cell without `outputs`, a code cell with a bogus `output_type`, a
  notebook whose `metadata.language_info` lacks `name`, and a notebook with `nbformat` deleted, in
  addition to the existing inherited-key extras. Each must produce at least one schema error.

The record’s new §2.12 and the cycle-log entry accurately describe the closure and keep AUD-P4B-02
(failed-run count) and AUD-P4B-04 (comparative round trip) as noted informational items. No app,
prior test, fixture, handoff, QA report, prior audit report or implementation code changed.

### A2. Independently reproduced closure evidence

| Check | Result |
| --- | --- |
| Targeted S5-07 + S5-08 | **8/8 passed** (S5-07 4/4, S5-08 4/4; 4 Chromium, 4 Firefox; 4 `file`, 4 `http`) |
| P4-B matrix | **28/28** (14 Chromium, 14 Firefox; 14 `file`, 14 `http`) |
| Negative control (`0286321...`, byte-exact P4-A app) | **28/28 failed** — every row fails on every combination; 0 passed |
| Rollback | **2/2** |
| Test list | **584 tests in 14 files** |
| Inline syntax / spec/helper parse / diff check | **OK (182,734 chars)** / **OK** / **clean** |
| App identity after all work | blobs/SHA/bytes/CRLF/lines unchanged from §1 |

The first targeted S5-07/S5-08 attempt hit transient `ERR_NAME_NOT_RESOLVED`/Google-Fonts console
noise in all eight `trackErrors` checks; the clean rerun was 8/8, and no assertion failed. This is the
same external-CDN boot noise recorded in the original report, not a test-logic failure.

### A3. Mutant verification

| Mutant | Change | Result |
| --- | --- | --- |
| CSS-only branch drop | `block.type === 'html' || block.type === 'css'` → `html` only | **S5-08 fails 4/4** — the CSS note is now pinned |
| Validator own-property revert | temp helper uses `key in props` / `key in value` | New S5-07 fixtures still include the `toString` extras; the reverted helper accepts those candidates (0 errors), so S5-07 would fail. New negatives for missing `nbformat`, code-without-outputs, bad `output_type` and missing `language_info.name` reject correctly in the committed helper. |

The app blob was re-verified as `6b8e525...` after the mutant; no repository application or test file
was edited by this review.

### A4. Full-matrix note

The remediation is test-only and the app is unchanged. I attempted the full 584-test matrix twice at
`--workers=4`; each attempt was **583/584** with only S5-09 failing outside its assertions:

- 583/584 — Chromium `S5-09` download-artifact `ENOENT`;
- 583/584 — Firefox `S5-09` 60 s CodeMirror boot timeout.

All 27 other P4-B rows and every other suite were green in those attempts. S5-09 run in isolation was
**4/4 passed**. I do not count the flaked attempts as passes. The last clean full-matrix figure remains
**584/584** at `--workers=4` from the `8167247` audit on the identical app blob; the only committed
change since then is this 16-line test addition plus two documentation files.

### A5. Findings status

- **AUD-P4B-01 (Low, CSS coverage): CLOSED.** S5-08 now pins both HTML and CSS notes; the CSS-only
  branch-drop mutant fails 4/4, and the app’s current output remains correct.
- **AUD-P4B-03 (Informational, negative-set breadth): CLOSED.** S5-07 now includes missing
  `nbformat`, code without outputs, bad `output_type` and missing `language_info.name`; the committed
  helper rejects all of them, and the inherited-key candidates still catch the `in`-check revert.
- **AUD-P4B-02 (Informational, failed-run count): remains documented.** The failed-run Jupyter
  count/output semantic is unchanged and remains a P4-E action; it is schema-valid and non-blocking.
- **AUD-P4B-04 (Informational, comparative round trip): remains documented.** S5-11 is still
  comparative; S5-08 independently pins the normal output mapping. No action is required for P4-B.

The QA closure remains valid (QA-P4B-01..09 closed; QA-P4B-10 noted as safe documented behavior). No
new application defect or regression was found.

### A6. Amended decision

**P4-B: PASS (amended; AUD-P4B-01 and AUD-P4B-03 CLOSED; AUD-P4B-02 and AUD-P4B-04 remain
Informational and documented). Gate G4: NOT DECLARED.** P4-C, P4-D, P4-E and P4-F remain; this
addendum amends the P4-B decision only and is not a Gate G4 declaration.

**Commit:** the only repository change in this amendment is this decision document, committed alone as
`Audit (independent, amendment): Phase 4 P4-B AUD-P4B-01/03 closed`. No push, merge, reset, clean,
stash or switch.
