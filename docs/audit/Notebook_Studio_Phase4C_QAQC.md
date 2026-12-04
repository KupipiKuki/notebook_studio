# Notebook Studio - Phase 4 P4-C independent QA/QC report

**Scope:** adaptive Markdown fences and exact code/markdown text (N13): app
`longestBacktickRun` / `chooseMarkdownFence` / `normalizeFenceLanguage` /
`exportMarkdownDocument`, the `exportMarkdown` handler, spec rows S5-13..S5-16,
handoff Addendum C and record section 3.

Reviewer: independent QA/QC (spawned reviewer; not the P4-C coder and not the Phase 4
auditor). Date: 2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`,
HEAD **`e687cb990fa019c6278cd2ea00d4bf147a92c7cd`** ("Phase 4 P4-C: adaptive Markdown
fences and exact code text (N13)") on top of `8a01dfb` (P4-B auditor amendment) and
`7a26ad7`, with `origin/wp/phase1` at `b2883f5`. The working tree was clean at the
start and end of the review; the only repository change made by this review is this
report.

**P4-C QA/QC verdict: PASS (amended 2026-12-04; originally PASS WITH FINDINGS).**
All 16 P4-C combinations pass (4 rows x 2 browsers x 2 origins), the full committed
matrix is 600/600 at `--workers=4`, stability is 80/80, and every requested fence/text
mutant is caught. No application defect was found: the export equals an independent
oracle exactly, Markdown cells are verbatim, and the adaptive fence covers every
embedded backtick run. The three original findings are retained in section 10 and are
closed by the remediation review in section 14: QA-P4C-01 and QA-P4C-02 are closed,
and QA-P4C-03 is closed as a documented test-side limitation. On the remediated spec
the byte-exact pre-P4-C control fails 12 of 16 combinations (S5-13/S5-15/S5-16) and
passes the four S5-14 verbatim-markdown combinations; the old 8/8 control figure is
retained as the pre-remediation history in section 7. The auditor's AUD-P4C-01 is
closed in section 15; AUD-P4C-02 remains the documented test-reader limitation.

**Gate G4 is not declared by this report.** P4-C contributes the adaptive-fence,
exact-code-text and verbatim-Markdown evidence only. P4-D (Studio Bus v2), P4-E
(failure UX / HTML reopen) and P4-F (static guards / final package) remain
unimplemented; gate declaration belongs to the independent auditor.

---

## 1. Reviewed submission and scope

- **Commit under review:** `e687cb9`; parent `8a01dfb`; base of the range
  `6b8e5258` is the pre-P4-C **app blob**, not a commit (see section 2).
- **Commit file set:** exactly five files - the app, the new P4-C spec, the Phase 4
  handoff, the implementation record and the cycle log:
  - `scripts/notebook-studio.html` (+43/-7)
  - `tests/phase4-c-markdown.spec.js` (new, 176 lines)
  - `docs/remediation/Notebook_Studio_Phase4_Handoff.md` (+7)
  - `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` (+81)
  - `docs/remediation/Notebook_Studio_Cycle_Log.md` (+6)
- **Application scope reviewed:** the four new Markdown helpers, `exportMarkdownDocument`,
  and the `#exportMarkdown` click handler. The surrounding export, renderer, import,
  storage and Studio Bus call sites were read to confirm scope.
- **Test scope reviewed:** `tests/phase4-c-markdown.spec.js` S5-13..S5-16 and the
  test-side `extractFencedBlocks` reader; `tests/helpers.js` storage/download helpers.
- **Explicitly out of scope / not implemented:** P4-D, P4-E and P4-F. None is claimed
  by this report.
- **Governing documents read, not modified:** `notebook_studio_remediation_plan.md`
  section 7 and Gate G4; handoff sections 3.3, 3.6, 7, 12.2, 16 and Addendum C;
  implementation record section 3; the P4-C cycle-log entry; the prior P4-A/P4-B QA
  and audit reports.

---

## 2. Identity and no-unrelated-change verification

Independently derived from git and the working tree, before and after all test,
control, probe and mutant runs:

| Item | Value |
| --- | --- |
| HEAD | `e687cb990fa019c6278cd2ea00d4bf147a92c7cd` |
| App git blob (`git hash-object`, also `HEAD:scripts/notebook-studio.html`) | `4991bdc5844e6858b0eb875545e517f6e01d699d` |
| App SHA-256 (CRLF working tree) | `16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D` |
| Bytes | **227,227** |
| CRLF pairs / logical lines | **5,668 / 5,669** (5,668 LF, final line not CRLF-terminated) |
| Pre-P4-C app blob | `6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2` (220,300 LF bytes) |
| Control file `%TEMP%\opencode\notebook-studio-pre-p4c.html` | 220,300 bytes; `git hash-object --no-filters` = `6b8e5258...`, re-verified after the control run |
| App diff pre-P4-C blob -> candidate | **1 hunk, 43 insertions / 7 deletions**, all in the Markdown export |

Note on the requested range: `6b8e5258` resolves to a **blob** (`git cat-file -t` =
`blob`), so `git diff 6b8e5258..HEAD` is not a valid commit range. I diffed the blob
directly (`git diff 6b8e5258 HEAD:scripts/notebook-studio.html`, identical to
`8a01dfb:scripts/notebook-studio.html -> HEAD:...`) and separately confirmed the tree
diff `8a01dfb..HEAD` contains only the five files listed in section 1.

Explicit no-unrelated-change checks (scoped diff plus source inspection):

- The single app hunk starts at the `#exportMarkdown` handler and ends at
  `downloadFile`; no other app hunk exists.
- No `.nb`/JSON document builder, Jupyter builder/parser, HTML export, `.md` import,
  storage key, `schemaVersion`, recovery envelope, P3 lifecycle, run-all/queue,
  teardown, SQL or Studio Bus code changed. A grep of the changed lines for those
  tokens returns zero hits.
- No persisted cell field was added or removed; `toPersistedCell` and
  `buildNotebookDocument` are untouched.
- No app test hook was added (`window.__*`, `__nbTest` or equivalent); the new spec
  uses only the real export menu/button and a test-side reader.
- The test-only `NB_APP_PATH` override was used only for the negative control and the
  temp mutants; the repository app blob and SHA-256 were re-verified after every run.

---

## 3. Method

1. Read the complete `8a01dfb..HEAD` app/test/documentation diff, the binding
   handoff rows, record section 3, Addendum C and the cycle-log entry. Read the
   surrounding export, editor-snapshot, import and storage code, not just the added
   lines.
2. Ran every browser suite sequentially, never concurrently: the P4-C matrix, the
   byte-exact negative control, P1, P2-A, P3-F, P4-A, P4-B, the full matrix at
   `--workers=4`, P4-C `--repeat-each=5`, rollback, `--list`, inline syntax,
   spec/helper parse and `git diff --check`.
3. Built seven requested/extra mutants as `%TEMP%` copies (never the working tree),
   ran the whole P4-C spec against each through `NB_APP_PATH`, and re-verified the
   repository app blob afterwards.
4. Ran an independent Chromium probe (plain Playwright, no app hooks) that seeded
   backtick runs (3/4/7), a standalone run line, an empty cell, CRLF content, an
   unknown/empty language and a Unicode + trailing-space Markdown cell, then compared
   the downloaded `.md` byte-for-byte against an independently built oracle.
5. Checked the committed test reader against the contract's closing-fence rule and
   checked the control rows for lock honesty.

---

## 4. Adversarial semantics review

### 4.1 Fence length

`longestBacktickRun` scans `String(content || '')` for maximal backtick runs and
returns the longest length (0 when none). `chooseMarkdownFence` returns
`` ` `` repeated `max(3, longest + 1)`.

- No backticks or 1-2 backticks -> 3.
- A 3-run -> 4; a 5-run -> 6; a 7-run -> 8 (all confirmed by tests and the probe).
- Because the opening fence is strictly longer than every run in the content, no
  content line can equal the closing fence. The probe's 7-run content produced an
  8-backtick fence and closed correctly.
- The lower bound of 3 keeps ordinary content on a standard fence.

### 4.2 Info string

`normalizeFenceLanguage` trims, lowercases, removes everything outside
`[a-z0-9_+.-]`, and returns `text` when the result is empty. For the reachable
canonical languages (python, javascript, html, css, json, yaml, markdown, sql) this
produces the canonical lowercase token; `Python` -> `python`, `not a lang!` ->
`notalang`, empty -> `text` at the helper level. The info string can therefore never
contain a backtick, space or newline.

Reachability caveat: the app's own load/import normalization
(`normalizeWorkspacePayload` -> `normalizeCell`) converts unknown or empty languages
to `python` before export. In an independent probe, seeded languages
`["Python", "not a lang!", "", "javascript", "markdown"]` became model languages
`["python", "python", "python", "javascript", "markdown"]`, so the `text` fallback is
defensive and not observable through the real export path. This is the basis of
QA-P4C-01; it is not a regression introduced by P4-C.

### 4.3 Markdown cells and exact code text

- Markdown cell: `cell.content` is appended unchanged, then exactly `\n\n`. No
  fence, escape or whitespace rewrite is applied.
- Code cell: `fence + info + '\n' + cell.content + '\n' + fence + '\n\n'`. The one
  structural newline after the info string and the one before the closing fence are
  the only added separators; the content itself is untouched. A trailing newline in
  the content therefore appears as an extra blank line before the closing fence and
  is recovered exactly by a line-based reader.
- Empty content produces an opening line, one empty line and the closing fence; the
  reader recovers the empty string.
- The independent probe built the expected document from the editor values and model
  languages and the download matched it byte-for-byte (`md === expected: true`),
  including a 4-run line, a 7-run line, an empty cell, Unicode and a Markdown cell
  with trailing spaces.

### 4.4 Test-side reader correctness

`extractFencedBlocks` matches an opening line with `/^(`{3,})([A-Za-z0-9_+.-]*)$/`,
then consumes lines until a line **exactly equal** to that fence. This matches the
export contract: the fence is longer than every content run, so the closing line is
unambiguous, and the reader removes only the structural newline after the info
string and the one before the close. Lower-bound edge cases (an empty block) read as
the empty string. The reader is test-side only (not an app API). Its limitations are
noted in QA-P4C-03.

### 4.5 CRLF

The export contains no CRLF rewrite. The live editor (CodeMirror) normalizes CRLF to
LF on input, and `syncActiveEditorsToModel` snapshots the editor text. The probe
seeded `CRLF1\r\nCRLF2`; the editor value and the exported Markdown both contained
`CRLF1\nCRLF2` and no `\r`. This matches Addendum C: exactness is defined on the
editor's LF text, and no CRLF-preservation claim is made.

### 4.6 Import unchanged

The `.md` import path is outside the single app hunk and was not modified. P4-C
therefore preserves the documented lossy interchange behavior (any other text becomes
one Markdown cell); no Markdown-to-notebook reconstruction is claimed.

---

## 5. Test integrity

- **No `.skip` / `.only`** in `tests/phase4-c-markdown.spec.js`; `--list` collects all
  16 P4-C tests.
- **No fixed sleeps.** The spec has no `waitForTimeout`; the only time control is
  `test.setTimeout(120000)`, the shared CDN boot budget used by the other Phase 4
  specs. Download waiting is event-based (`waitForEvent('download')`).
- **No weakened assertions found.** S5-13 asserts exact fence lengths 4 and 6 and
  exact contents; S5-14 asserts the header + full source prefix, containment and zero
  extracted fences; S5-15 asserts the exact language list, the safe-token regex and
  fence length 3; S5-16 asserts six exact code contents, six language tokens, the
  6-backtick fence and verbatim Markdown. All rows also require
  `trackErrors(...).expectNone()`.
- **Extractor is test-side only**; the app exposes no test hook and the spec reads
  only the downloaded document.
- **Locks are honest.** The unchanged pre-P4-C app already emitted Markdown cells
  verbatim and used the canonical (lowercase) language as the info string, so S5-14
  and S5-15 pass on the control as documented locks. They are not discriminators for
  the new fence work.
- **Discriminators are non-vacuous.** S5-13 and S5-16 fail on all four
  browser/origin combinations against the fixed-fence control, and every fence/text
  mutant is caught by at least one of them (section 8).

---

## 6. Test evidence

All browser suites were run sequentially, never concurrently, with both default
projects (Chromium and Firefox).

| Check | Command | Result |
| --- | --- | --- |
| P4-C matrix | `npx playwright test tests/phase4-c-markdown.spec.js --workers=4 --reporter=line` | **16/16 passed** (8 Chromium, 8 Firefox; 8 `file://`, 8 `http://`; each row 4/4) |
| Negative control | same spec with `NB_APP_PATH=%TEMP%\opencode\notebook-studio-pre-p4c.html` | **8 failed / 8 passed** (4/4 failed and 4/4 passed per browser; 4/4 each per origin) |
| P1 import + persistence | `npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --workers=4` | **232/232 passed** |
| P2-A security + strengthening | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --workers=4` | **82/82 passed** |
| P3-F static guards | `npx playwright test tests/phase3-f-static-guards.spec.js --workers=4` | **6/6 passed** |
| P4-A regression | `npx playwright test tests/phase4-a-format.spec.js --workers=4` | **36/36 passed** |
| P4-B regression | `npx playwright test tests/phase4-b-jupyter.spec.js --workers=4` | **28/28 passed** |
| Full committed matrix | `npx playwright test --workers=4 --reporter=line` | **600/600 passed** (300 Chromium, 300 Firefox) in 6.5 min |
| Stability | `npx playwright test tests/phase4-c-markdown.spec.js --repeat-each=5 --workers=4` | **80/80 passed** in 48 s; no Firefox font-CDN CORS failures, so no `--workers=1` rerun was needed |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --workers=4` | **2/2 passed** |
| Test list | `npx playwright test --list` | **600 tests in 15 files** |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK (184,029 chars)** |
| Spec/helper parse | `node --check tests/phase4-c-markdown.spec.js`; `node --check tests/helpers.js` | **OK** |
| Whitespace | `git diff --check 8a01dfb..HEAD` | **clean** |

**Per-row P4-C matrix:** S5-13 4/4, S5-14 4/4, S5-15 4/4, S5-16 4/4.

The full matrix is the prior 584 tests plus the 16 P4-C tests; the P4-C rows were
green in the standalone run, the stability run and the full run.

---

## 7. Negative control

Control app: byte-exact pre-P4-C file from blob `6b8e5258...`, 220,300 LF bytes,
hash-verified before and after; `NB_APP_PATH` pointed the whole spec at it, then the
environment variable was removed.

| Row | Chromium `file` | Chromium `http` | Firefox `file` | Firefox `http` | Classification |
| --- | --- | --- | --- | --- | --- |
| S5-13 | **FAIL** | **FAIL** | **FAIL** | **FAIL** | non-vacuous discriminator |
| S5-14 | pass | pass | pass | pass | honest pre-green lock |
| S5-15 | pass | pass | pass | pass | honest pre-green lock |
| S5-16 | **FAIL** | **FAIL** | **FAIL** | **FAIL** | non-vacuous discriminator |

Observed totals: **8 failed / 8 passed**, exactly the documented control. The S5-13
failures are the fixed 3-backtick fence (`Expected: 4, Received: 3`); the S5-16
failures are the same fixed fence (`Expected: 6, Received: 3`) and truncated content.
S5-14 passes because the old exporter already wrote Markdown cells verbatim; S5-15
passes because the old exporter already wrote the canonical lowercase language for
the tested cells. No control row was weakened.

---

## 8. Independent mutants

Each mutant was a `%TEMP%\opencode\p4c-mutants\*.html` copy; the repository app was
never edited, and its blob/SHA-256 were re-verified after the runs.

| Mutant | Change | Observed result | Caught by |
| --- | --- | --- | --- |
| a - fixed fence | `chooseMarkdownFence` always returns 3 backticks | 8 failed / 8 passed | S5-13 and S5-16, all four combinations each |
| b - off by one | `max(3, longest)` instead of `max(3, longest + 1)` | 8 failed / 8 passed | S5-13 and S5-16, all four combinations each |
| c - markdown altered | escape inline backticks in Markdown cell source | 4 failed / 12 passed | S5-14, all four combinations; no other row |
| d - info string altered | `yaml` -> `yml` (targeted) | 4 failed / 12 passed | S5-15, all four combinations; no other row |
| d2 - info string hardcoded | every language -> `text` | 12 failed / 4 passed | S5-13, S5-15 and S5-16 |
| e - trailing newline stripped | remove one `\n` from code content | 4 failed / 12 passed | S5-16, all four combinations; no other row |
| e2 - extra newline added | add one newline before the closing fence | 8 failed / 8 passed | S5-13 and S5-16 (the extra blank line also changes no-trailing-newline fixtures) |
| f - normalization removed | return `String(language)` unchanged | **16/16 passed** | **survivor** - see QA-P4C-01 |

Rows (a), (b), (e) and (e2) confirm S5-13/S5-16 are the fence/text discriminators.
Rows (c) and (d) show S5-14 and S5-15 can isolate their own behaviors. The
normalization-removal survivor is a test-coverage gap, not an app defect: every
language that reaches the exporter from the UI/import path is already canonical
(section 4.2), so removing the helper's transformation is invisible to the committed
fixtures.

---

## 9. Independent probe (behaviors not isolated by the committed rows)

A plain Playwright Chromium probe seeded one notebook with:

- a code cell containing a 4-backtick run line and an inline 3-run;
- a code cell containing standalone 7-backtick lines and blank lines;
- an empty code cell;
- a code cell seeded with CRLF;
- a Markdown cell with Unicode, trailing spaces and inline content;
- unknown (`not a lang!`) and empty languages.

Results:

| Check | Result |
| --- | --- |
| Downloaded `.md` equals an independently built oracle (editor values + model languages) | **true** |
| Markdown cell source appears verbatim | **true** |
| Any `\r` in the export | **none** |
| CRLF content in the editor/export | `CRLF1\nCRLF2` (CodeMirror normalization, as Addendum C states) |
| Fence lengths for 4-run / 7-run / empty / CRLF cells | 5 / 8 / 3 / 3 |
| Seeded unknown/empty languages after app load | `python` / `python` (upstream normalization) |

The oracle match is the strongest independent check: it covers the header, every
fence, every info string, every content byte and the Markdown block without reusing
the committed extractor.

---

## 10. Findings

### QA-P4C-01 (Low - S5-15 does not test the normalization it claims to lock)

**Evidence.** S5-15 seeds only canonical, already-lowercase languages
(python/javascript/sql/yaml/json) and asserts the same tokens. A temp mutant that
replaces `normalizeFenceLanguage` with `return String(language || '')` (no trim,
lowercase, filter or fallback) passes the entire P4-C spec **16/16**. The handoff row
S5-15 and section 3.3 also require "empty/unknown -> text", but the app's pre-existing
load/import normalization converts unknown and empty languages to `python` before the
exporter sees them; an independent probe confirmed this. The `text` fallback is
therefore unreachable through the real export path and is not exercised by any row.
The implementation itself is correct for all reachable inputs; this is a
test/documentation gap.

**Impact.** A future regression that removes or weakens the info-string normalization
would not be caught by the committed suite. Severity is low because all reachable
languages are already canonical and the exported info strings remain valid.

**Recommendation.** Either document that empty/unknown languages are normalized to
`python` upstream (and remove the "empty/unknown -> text" claim from the row), or add
a row that exercises the helper's fallback through a legitimate path if one exists.
Do not add an app test hook solely for this.

### QA-P4C-02 (Informational - S5-14 does not include the Markdown Unicode/trailing-newline cases listed in the row)

**Evidence.** Handoff 7.2 describes S5-14 with trailing spaces/newlines, Unicode and
`<div>`-looking text. The committed S5-14 covers trailing spaces, `<div>`, inline
backticks and no trailing newline, but no Unicode and no trailing newline; S5-16's
Markdown cell is the plain `# Doc\n\nPlain prose.`. The independent probe confirms the
application emits Unicode Markdown verbatim, so this is a coverage observation, not a
behavioral defect.

**Recommendation.** Add a Unicode + trailing-newline Markdown cell to S5-14 or S5-16
when the row is next touched.

### QA-P4C-03 (Informational - the test-side fence reader is not a Markdown parser)

**Evidence.** `extractFencedBlocks` treats any top-level line matching
``^(`{3,})([A-Za-z0-9_+.-]*)$`` as an opening fence. A Markdown cell whose source
contains a standard fenced code block (a legal, common Markdown construct) would be
counted as an exported code block; S5-14's `toHaveLength(0)` assertion would then fail
even though the export is correct. The current fixtures use inline backticks only, so
the reader is adequate for these rows. The reader also requires a closing fence
exactly equal to the opener, which matches this export contract but is stricter than
CommonMark (which allows a longer closing fence). This is test-side only.

**Recommendation.** If a future fixture adds a fenced block inside a Markdown cell,
parse by export structure (e.g. header + cell boundaries) rather than by scanning all
fence-looking lines.

---

## 11. Residuals and limitations

- Markdown remains a documented lossy interchange format: `.md` import does not
  reconstruct cells, identity or metadata. P4-C neither claims nor tests otherwise.
- CRLF is normalized to LF by CodeMirror before export; no CRLF-preservation claim is
  made (Addendum C). The probe confirms LF output.
- P4-D..P4-F are not implemented. Studio Bus v2/at-most-once delivery, failure UX and
  HTML reopen safety, and the final static guards are outside this report.
- The P4-C control rows are locks, not discriminators: S5-14/S5-15 pass on the old
  app by design and must not be credited as evidence that the adaptive-fence
  remediation works. That credit belongs to S5-13/S5-16 and the mutant results.

---

## 12. Gate G4 and verdict

**Gate G4: NOT DECLARED.** G4 requires format fixture round trips preserving all
documented fields, Jupyter validation with documented polyglot limitations,
at-most-once cross-studio delivery, and accurate fail/retry states. P4-C supplies only
the Markdown adaptive-fence and exact-text portion of that gate. P4-D, P4-E and P4-F
remain.

**P4-C verdict: PASS (amended 2026-12-04; originally PASS WITH FINDINGS).** The
adaptive Markdown fence and exact-text remediation is accepted: the app identity is
unchanged, the export is exact against an independent oracle, the 16-combination
matrix and the full 600-test matrix are green, the negative control fails exactly the
three intended rows on every combination, and the locks are honest. The original
findings in section 10 are retained for history and are closed in section 14;
QA-P4C-01/02 are closed by the remediated rows, and QA-P4C-03 is closed as a
documented test-side limitation. No app change is required by this report.

---

## 13. Committed artifact

This report is the only change made by the review:

```
docs/audit/Notebook_Studio_Phase4C_QAQC.md
```

The app, tests, handoff, implementation record, cycle log, prior reports and fixture
were not modified; nothing was pushed, merged, reset, cleaned, stashed or switched.

---

## 14. Addendum (2026-12-04) - QA-P4C-01/02/03 closure on `ca280b3`

**Closure status: QA-P4C-01 CLOSED, QA-P4C-02 CLOSED, QA-P4C-03 CLOSED (noted).
Amended P4-C verdict: PASS.** The original findings in section 10 are retained
unchanged as the historical record. This addendum records my own re-verification of
the remediation commit; it does not rely on the record's claims.

### A1. Remediation submission and identity

- **HEAD:** `ca280b3715d06fcbd7ba030230c53e6b8ebd4f49` ("Phase 4 P4-C QA
  remediation: normalizer mutant coverage, Markdown exactness, reader note
  (QA-P4C-01..03)") on top of my report `361a904`, itself on `e687cb9`.
- **Files changed by `ca280b3`:** exactly four - `tests/phase4-c-markdown.spec.js`
  (+47/-5), the Phase 4 handoff (+16), the implementation record (+29/-3) and the
  cycle log (+4). No app or fixture change.
- **App diff `e687cb9..HEAD -- scripts/notebook-studio.html`:** empty. Blob
  `4991bdc5844e6858b0eb875545e517f6e01d699d`; SHA-256
  `16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D`; 227,227
  bytes. Re-verified after the control and all mutant runs.
- **Prior reports:** `git log 361a904..HEAD -- docs/audit` is empty; my `361a904`
  report was not modified by the coder.

### A2. QA-P4C-01 closure (normalizer is now load-bearing)

S5-15 keeps the original canonical-language assertions and now drives the real
language control (not an app hook):

1. it adds a synthetic option `Weird Lang`, sets the select to it and dispatches
   `change`; the app's own `onchange` assigns `cell.language = 'Weird Lang'`; the
   export must emit `weirdlang`;
2. it sets the select value to `''` (the DOM value for a non-option string),
   dispatches `change`; the export must emit `text`.

Independent mutants (TEMP app copies, `NB_APP_PATH`, full 16-test spec each):

| Mutant | Observed | Rows that failed |
| --- | --- | --- |
| emit `String(cell.language || '')` instead of `normalizeFenceLanguage` | 12 passed / 4 failed | S5-15 4/4: Chromium file/http, Firefox file/http |
| lowercase but do not strip spaces | 12 passed / 4 failed | S5-15 4/4: Chromium file/http, Firefox file/http |

The raw-language mutant emits `Weird Lang` (a space in the info string) and `''`
(no `text` fallback), so the extracted language list no longer equals the expected
`['weirdlang', ...]` / `['text', ...]`. The lower-case-only mutant leaves
`weird lang` in the fence line and fails the same equality. The other three rows stay
green in both mutant runs because their languages are canonical.

The strengthened negative control behaves as documented: **12 failed / 4 passed** -
S5-13, S5-15 and S5-16 fail on all four browser/origin combinations; S5-14 passes on
all four. S5-15 is now a non-vacuous discriminator, not just a canonical-language
lock. QA-P4C-01 is **CLOSED**.

**Residual R-P4C-01 (Informational, new).** The synthetic value only exercises case,
space and the empty fallback. An extra mutant that lowercases and removes whitespace
but leaves other disallowed characters (I used `.replace(/\s/g, '')`, so `!` survives)
passes **16/16**. The app's exact `[a-z0-9_+.-]` character class is therefore not
fully locked by S5-15, although the application code is correct and the pinned rule is
documented in Addendum D. This is narrower than the original finding (removing the
normalizer entirely is now caught) and is recorded as a residual, not a reopening:
a further synthetic value such as `Weird!Lang` would close it if desired.

### A3. QA-P4C-02 closure (S5-14 is byte-exact)

The old `startsWith` + `toContain` assertions are gone. S5-14 now asserts:

```
expect(md).toBe('# phase4c.nb\n\n' + source + '\n\n');
```

with `source` containing inline backticks, `<div>`-looking text, trailing spaces,
Unicode (`\u{1F600}` and `café`) and two trailing newlines.

- Normal matrix: **4/4 passed** (both browsers, both origins), and **8/8** across
  S5-14 + S5-15 in the targeted rerun.
- P4-B control: **4/4 passed** - the old exporter already emitted Markdown cells
  verbatim, so this remains an honest pre-green lock.
- Mutant check: an app copy that appends one space after the Markdown cell source
  fails S5-14 **4/4**; the other rows remain green (12 passed / 4 failed). The
  assertion is therefore genuinely byte-exact.

QA-P4C-02 is **CLOSED**.

### A4. QA-P4C-03 closure (documented reader limitation)

`extractFencedBlocks` now carries an explicit limitation comment: any top-level line
of 3+ backticks plus an allowed info string is treated as an opening fence, so a
Markdown cell that embeds its own fenced code block would be misread; fixtures avoid
that shape. The reader logic is otherwise unchanged, is test-side only, and does not
affect the app. The finding was Informational and asked for documentation; QA-P4C-03
is **CLOSED (noted)**.

### A5. Re-verification evidence

All browser runs were sequential; no suite ran concurrently.

| Check | Command | Result |
| --- | --- | --- |
| S5-14 + S5-15 | `npx playwright test tests/phase4-c-markdown.spec.js -g "S5-14|S5-15" --workers=4` | **8/8 passed** (S5-14 4/4, S5-15 4/4) on the quiet rerun |
| P4-C matrix | `npx playwright test tests/phase4-c-markdown.spec.js --workers=4` | **16/16 passed** (8 Chromium, 8 Firefox; 8 file, 8 http; each row 4/4) |
| Negative control | same spec with the byte-exact P4-B app via `NB_APP_PATH` | **12 failed / 4 passed** (per browser 6 failed / 2 passed; per origin 6 failed / 2 passed; S5-14 the only passing row) |
| Full matrix | `npx playwright test --workers=4` | **600/600 passed** in 6.5 min |
| Stability | `npx playwright test tests/phase4-c-markdown.spec.js --repeat-each=5 --workers=4` | **80/80 passed** in 52 s |
| Test list | `npx playwright test --list` | **600 tests in 15 files** |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK (184,029 chars)** |
| Spec parse | `node --check tests/phase4-c-markdown.spec.js` | **OK** |
| Whitespace | `git diff --check` (report staged later) | **clean** |

Environmental note: the first targeted S5-14/S5-15 run was 5/8 because three Firefox
workers timed out waiting 60 s for `.notebook-cell .CodeMirror` during app boot (Google
Fonts/CDN), with no assertion executed; the immediate rerun at the same
`--workers=4` was 8/8 in 9 s. This is the known boot-budget flake class recorded in the
Phase 1/2 evidence, not a P4-C behavior failure.

### A6. Documentation consistency

- Handoff Addendum D says `normalizeFenceLanguage` is trim, lowercase, delete
  everything outside `[a-z0-9_+.-]`, and return `text` only when the result is empty.
  The app source matches this exactly:
  `String(language || '').trim().toLowerCase().replace(/[^a-z0-9_+.-]/g, '')` then
  `cleaned || 'text'`.
- Addendum D records the changed control classification (P4-B app now fails S5-15),
  which matches my **12 failed / 4 passed** run.
- Record section 3.8 describes the same three closures and the same 12/4 control; its
  quoted 16/16, 80/80, 600/600, 600-in-15-files, 184,029-char and 2/2 rollback
  figures match my independent runs (the 2/2 rollback is included in the 600-test
  full matrix).
- No prior audit report, handoff section, record section before 3.8, cycle-log entry
  before the remediation entry, app file or test fixture was modified by this
  re-review; the only change is this addendum.

### A7. Amended verdict

**P4-C QA/QC verdict: PASS.** QA-P4C-01 and QA-P4C-02 are closed with independent
mutant/control evidence, and QA-P4C-03 is closed as a documented test-side limitation.
Residual R-P4C-01 (the punctuation class is not fully locked by the synthetic value) is
informational and does not reopen the original finding. **Gate G4 remains NOT
DECLARED**; P4-D..P4-F remain unimplemented. The only repository change in this
re-review is the appended addendum and the amended verdict in this report.

---

## 15. Addendum (2026-12-04) - AUD-P4C-01 closure on `e2b36cc`

**Status: AUD-P4C-01 CLOSED; AUD-P4C-02 remains Informational (test-side reader).
P4-C verdict remains PASS.** This addendum is my own focused re-verification of the
auditor remediation commit; it does not rely on the record's claims.

### B1. Submission and identity

- **HEAD:** `e2b36ccd88a2461290327bb0695b0e60a5640451` ("Phase 4 P4-C auditor
  remediation: punctuation probe closes AUD-P4C-01") on top of `d82835c` (auditor
  decision), `21d54c4`, my closure report `9b2e4c5` and `ca280b3`.
- **Files changed by `e2b36cc`:** four - the P4-C spec (+14), the handoff (+4/-2),
  the implementation record (+22/-6) and the cycle log (+4). No app, fixture or prior
  report change.
- **App diff `ca280b3..HEAD -- scripts/notebook-studio.html`:** empty. Blob
  `4991bdc5844e6858b0eb875545e517f6e01d699d`; SHA-256
  `16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D`.
  Re-verified after both mutants.
- **Prior reports:** `git log 9b2e4c5..HEAD -- docs/audit/Notebook_Studio_Phase4C_QAQC.md`
  is empty; the coder did not modify this QA report or any earlier report.

### B2. Change under review

S5-15 keeps the canonical assertions and the two earlier probes (`Weird Lang` ->
`weirdlang`, empty -> `text`), then adds a synthetic `C++ (legacy)` option on the real
language `<select>` and expects `c++legacy`. The implementation is unchanged:
`String(language || '').trim().toLowerCase().replace(/[^a-z0-9_+.-]/g, '')` keeps
`+`, deletes space/parentheses, and would return `text` only for an empty result.

### B3. Independent mutant evidence

Both mutants were `%TEMP%\opencode\p4c-mutants-aud\*.html` copies, run through the
full 16-test P4-C spec via `NB_APP_PATH`; the repository blob was re-verified after
each.

| Mutant | Observed | Rows that failed |
| --- | --- | --- |
| lowercase + whitespace strip only (punctuation survives; would emit `c++(legacy)`) | 12 passed / 4 failed | S5-15 4/4: Chromium file/http, Firefox file/http |
| allowed class without `+` (would emit `clegacy`) | 12 passed / 4 failed | S5-15 4/4: Chromium file/http, Firefox file/http |

An additional mutant that removes only `.` from the allowed class still passes
**16/16**: no fake language in S5-15 contains a literal period. This is recorded as
**R-P4C-02 (Informational)** below. It does not weaken the closure of the reported
gap: the whitespace-only-strip mutant that motivated AUD-P4C-01 is now caught, and the
allowed `+` deletion is caught too.

### B4. Re-verification evidence

| Check | Command | Result |
| --- | --- | --- |
| S5-15 focused | `npx playwright test tests/phase4-c-markdown.spec.js -g "S5-15" --workers=4` | **4/4 passed** on the clean rerun |
| P4-C matrix | `npx playwright test tests/phase4-c-markdown.spec.js --workers=4` | **16/16 passed** (8 Chromium, 8 Firefox; 8 file, 8 http; each row 4/4) |
| Negative control | same spec with the byte-exact P4-B app via `NB_APP_PATH` | **12 failed / 4 passed**; S5-13/S5-15/S5-16 fail on all four combinations, S5-14 passes 4/4 |
| Full matrix | `npx playwright test --workers=4` | **600/600 passed** in 6.5 min |
| Stability | `npx playwright test tests/phase4-c-markdown.spec.js --repeat-each=5 --workers=4` | **80/80 passed** in 52 s |
| Test list | `npx playwright test --list` | **600 tests in 15 files** |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK (184,029 chars)** |
| Spec parse / whitespace | `node --check` on the P4-C spec; `git diff --check ca280b3..HEAD` | **OK / clean** |

Environmental note: the first focused S5-15 attempt was 0/4 because the app's
Google-Fonts requests failed with `ERR_NAME_NOT_RESOLVED` / CORS console errors at the
final `mon.expectNone()`; all punctuation assertions had already passed. The immediate
rerun at the same `--workers=4` was 4/4 in 14 s. This is the known CDN boot/egress
noise class, not a P4-C behavior failure.

### B5. Documentation consistency and residuals

- Handoff Addendum D now records the third probe (`C++ (legacy)` -> `c++legacy`) and
  says it pins the allowed `+`/`.` and the deletion of spaces and parentheses. The
  implementation matches; the **`.` part is not actually exercised** by the probe,
  which is R-P4C-02 (wording overstatement plus a narrow coverage gap, informational).
- Record sections 3.5, 3.8 and 3.9 describe the same probe, the closed residual and
  the unchanged **12 failed / 4 passed** control; my runs match those counts. The
  cycle-log entry's "S5-15 targeted 8/8 Chromium" is consistent with a Chromium-only
  targeted run; my independent run was 4/4 across both browsers and both origins.
- **AUD-P4C-02 remains Informational**: the test-side extractor still cannot
  distinguish a fenced block inside a Markdown cell; it carries the limitation comment
  from QA-P4C-03, and fixtures avoid that shape. The app emits Markdown verbatim and
  is unaffected.
- **R-P4C-02 (Informational, new):** the literal `.` (and `-`/`_`) allowed characters
  are not directly exercised; a mutant that drops `.` from the class survives 16/16.
  The app code is correct. A future synthetic value such as `foo.bar` would pin it.
  This does not reopen AUD-P4C-01, whose actionable gap (punctuation-deletion /
  whitespace-only strip) is now caught.
- No app, test, handoff, record, cycle log, auditor decision, fixture or prior report
  was modified by this re-review; only this report addendum and the verdict sentence.

**Amended status: AUD-P4C-01 CLOSED; AUD-P4C-02 Informational; P4-C verdict PASS;
Gate G4 NOT DECLARED.**
