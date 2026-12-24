# Notebook Studio — Phase 4 P4-C independent auditor decision (adaptive Markdown fences and exact text)

Auditor: independent (spawned reviewer; not the P4-C coder, QA/QC reviewer or prior-phase auditor). Date:
2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`21d54c4b0617a4a4124cf4c6204891cea85ad5fc` ("Docs: note P4-C QA closure and informational residual
R-P4C-01"), on top of `9b2e4c5` (QA closure), `ca280b3` (QA remediation), `361a904` (QA report),
`e687cb9` (P4-C), and the P4-B final baseline (`8a01dfb`, app blob `6b8e5258...`). origin/wp/phase1 is
`b2883f5` (Phase 3 pushed). The working tree was clean at the start and end of the audit; the only
repository change made by this review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §7 and Gate G4;
`docs/remediation/Notebook_Studio_Phase4_Handoff.md` §3.3, §7, Addenda C and D;
`docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` §3 (including §3.8 and
R-P4C-01); `docs/audit/Notebook_Studio_Phase4C_QAQC.md` (including its amended PASS); the P4-C cycle-log
entries; and prior auditor decisions for format.

**P4-C decision: PASS (approved with non-blocking findings AUD-P4C-01/02).** The Markdown export now
chooses a fence longer than every backtick run in the code cell, emits Markdown cells verbatim, and
normalizes the info string exactly as locked. Code and Markdown text are byte-exact between the
structural separators, `.md` import is unchanged, and the adaptive-fence work is isolated to the
Markdown export. No application defect was found in the P4-C scope. The two findings are a narrow
test-coverage gap (R-P4C-01) and the documented test-side extractor limitation; neither blocks P4-C.

**Gate G4: NOT DECLARED.** P4-C contributes the Markdown adaptive-fence and exact-text evidence only.
P4-D (Studio Bus v2), P4-E (failure UX) and P4-F (static guards/final package) remain, and the
declaration belongs to the independent auditor after the full G4 evidence exists. The uncommitted
`%TEMP%` cross-studio comparison draft is not part of this batch and was not treated as evidence.

---

## 1. Reviewed submission and identity

| Item | Independently verified value |
| --- | --- |
| HEAD | `21d54c4b0617a4a4124cf4c6204891cea85ad5fc` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `4991bdc5844e6858b0eb875545e517f6e01d699d` |
| App SHA-256 (CRLF working tree) | `16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D` |
| Bytes | **227,227** |
| CRLF pairs | **5,668** |
| Lines | **5,669** |
| P4-B baseline | commit `8a01dfb`, app blob `6b8e5258fe28398a9a8d2ed15d7e38d642e2e6b2` |
| Pre-P4-C control | `%TEMP%\opencode\notebook-studio-pre-p4c.html`, blob `6b8e5258...`, 220,300 LF bytes, `git hash-object --no-filters` verified |
| `git diff 8a01dfb..HEAD -- scripts/notebook-studio.html` | 43 insertions / 7 deletions, confined to the Markdown export handler and its new helpers |

The application diff contains only:

- the `exportMarkdown` handler using `exportMarkdownDocument(nb)`;
- `longestBacktickRun` / `chooseMarkdownFence`;
- `normalizeFenceLanguage`;
- `exportMarkdownDocument`.

Explicit no-change checks (diff plus source inspection):

- No `.nb`/JSON, Jupyter, HTML export or import change; `.md` import is untouched.
- No storage key, `STATE_KEY`, workspace `schemaVersion`, P3 lifecycle, Studio Bus or persisted cell
  field change.
- No app test hook (`window.__*`, `data-test`, `NB_APP_PATH` branch or equivalent). The P4-C spec has
  no `.only`, `.skip`, `fixme` or fixed sleep.
- No new runtime/build dependency and no second HTML file.

The app blob was re-verified as `4991bdc5...` after all browser runs and mutants; the control remained
`6b8e5258...`; the working tree stayed clean.

---

## 2. Contract and adversarial semantics review

### 2.1 Fence length

`longestBacktickRun` scans `String(content || '')` for maximal backtick runs and returns the longest
length. `chooseMarkdownFence` returns a run of `max(3, longest + 1)` backticks (app 4495–4509). Because
the opening fence is strictly longer than every run in the content, no content line can equal the
closing fence. Independent probes confirmed:

- a cell whose entire content is exactly three backticks gets a 4-backtick fence;
- a cell whose entire content is exactly five backticks gets a 6-backtick fence and round-trips exactly;
- content with 3- and 5-run lines gets 4- and 6-backtick fences (S5-13/S5-16);
- the QA probe’s 7-run content gets an 8-backtick fence (source logic is the same `longest + 1` rule).

### 2.2 Info string

`normalizeFenceLanguage` is exactly `trim`, lowercase, delete every character outside
`[a-z0-9_+.-]`, and return `text` only when the result is empty (app 4511–4514). This matches handoff
Addendum D. Canonical languages pass through; `Weird Lang` becomes `weirdlang`; empty becomes `text`;
an independent DOM probe with `foo.bar` produced `foo.bar` (the dot is in the allowed class). The info
string cannot contain a backtick, space or newline.

### 2.3 Markdown cells and exact code text

`exportMarkdownDocument` emits `# <name>\n\n`, then for a Markdown cell `cell.content + '\n\n'` with no
fence, escape or whitespace rewrite, and for a code cell
`fence + info + '\n' + cell.content + '\n' + fence + '\n\n'`. The only structural additions are the
newline after the info string and the one before the closing fence. S5-14 asserts the entire document
is exactly `header + source + '\n\n'` with a source containing inline backticks, `<div>`, trailing
spaces, Unicode and two trailing newlines. S5-16 round-trips six code cells (including a 5-backtick
line, an empty cell, blank lines, trailing newline, Unicode and SQL) and checks Markdown presence.

Independent edge probes confirmed:

- a Markdown cell containing its own fenced code block is emitted **verbatim**; the app does not
  confuse it with an exported code cell (the test-side extractor is the only limitation, §6);
- a source ending in newlines is preserved exactly; the structural `\n\n` is added after it, not
  normalised away;
- CRLF input is normalised to LF by CodeMirror before export; the output contains no `\r`, exactly as
  handoff Addendum C states. No CRLF-preservation is claimed.
- empty content produces an opening line, one empty content line and the closing fence; the exact
  empty string is recovered.

### 2.4 Import unchanged

The `.md` import path is outside the single app hunk and is unchanged: any other text still becomes
one Markdown cell. Markdown remains a documented lossy interchange format; no
Markdown→notebook/cell reconstruction is claimed.

---

## 3. Test-integrity review

`tests/phase4-c-markdown.spec.js` is a new file; no prior test was changed. It has no `.only`,
`.skip`, `fixme` or fixed sleeps. The only time control is the shared `test.setTimeout(120000)`; the
downloads are event-based. The test-side reader reads only the downloaded document and documents its
own limitation (QA-P4C-03); it is not an app API and the app exposes no test hook.

- **S5-13** builds a 3-run line and a 5-run inline content, asserts fence lengths 4 and 6 and exact
  extracted content. Non-vacuous: the fixed-fence and off-by-one mutants fail it 4/4 each.
- **S5-14** now asserts the entire document byte-exactly (`header + source + '\n\n'`), with Unicode,
  trailing spaces and trailing newlines, and asserts zero extracted code blocks. The old
  `startsWith`/`toContain` form is gone; the escape/extra-newline mutants fail it 4/4.
- **S5-15** keeps canonical-language/fence assertions and drives the real language `<select>` to a
  synthetic `Weird Lang` option (expects `weirdlang`) and to the empty DOM value (expects `text`). The
  independent lowercase-only mutant fails it 4/4 and the pre-P4-C control fails it 4/4; removing the
  normalizer no longer survives.
- **S5-16** asserts six exact code contents, six languages, the 6-backtick fence and Markdown
  presence. Fixed-fence/off-by-one and trailing-newline-strip mutants fail it 4/4.

The only test-side caveat is the documented reader limitation: a Markdown cell embedding a fenced
code block would be counted as an exported block, so S5-14’s `toHaveLength(0)` would fail even though
the app output is correct. No current fixture embeds such a fence; the limitation is test-only.

---

## 4. Negative control (byte-exact P4-B app)

The control file was extracted from blob `6b8e5258...` (220,300 LF bytes) and its git-blob identity was
re-verified before and after the run. The observed classification is exactly the handoff Addendum D
classification:

| Row | Chromium file | Chromium http | Firefox file | Firefox http | Classification |
| --- | --- | --- | --- | --- | --- |
| S5-13 | FAIL | FAIL | FAIL | FAIL | Discriminator — fixed 3-backtick fence |
| S5-14 | PASS | PASS | PASS | PASS | Verbatim-Markdown lock (old app already emitted Markdown cells verbatim) |
| S5-15 | FAIL | FAIL | FAIL | FAIL | Discriminator — no info-string normalization |
| S5-16 | FAIL | FAIL | FAIL | FAIL | Discriminator — fixed fence truncates/exposes embedded runs |

Observed totals: **12 failed / 4 passed** — 6 failed + 2 passed per browser; 6 failed + 2 passed per
origin. The three discriminators fail on every combination; S5-14 passes as the documented verbatim
lock. The failures are assertion failures (fence length/raw info string), not timeouts or environment
noise; no control pass was counted for a timeout.

---

## 5. Independent mutants

Each mutant was a `%TEMP%` copy of the candidate app run through `NB_APP_PATH` against the full P4-C
spec at `--workers=4`. The repository app was re-verified as `4991bdc5...` afterwards.

| Mutant | Change | Failed rows (4 combinations each) | Result |
| --- | --- | --- | --- |
| (a) | Always use a fixed 3-backtick fence | S5-13 4/4 and S5-16 4/4 | Caught — 8 failed / 8 passed |
| (b) | Fence = `max(3, longest)` (off by one) | S5-13 4/4 and S5-16 4/4 | Caught — 8 failed / 8 passed |
| (c) | Escape `<` in Markdown cell source | S5-14 4/4 | Caught — 4 failed / 12 passed |
| (d) | Lowercase but do not trim/delete spaces or fallback | S5-15 4/4 | Caught — 4 failed / 12 passed |
| (e) | Trim/lowercase and strip only whitespace, leaving punctuation | none | **Survivor** — 16/16 passed; R-P4C-01 |
| (f1) | Add an extra newline after a Markdown cell | S5-14 4/4 | Caught — 4 failed / 12 passed |
| (f2) | Strip one trailing newline from code content | S5-16 4/4 | Caught — 4 failed / 12 passed |

No fence, Markdown-source or info-string behavior mutant survived except the intentional R-P4C-01
punctuation-only gap. The app behavior for that gap is correct; it is a test-coverage limitation, not a
behavior defect.

---

## 6. Findings

### AUD-P4C-01 — The info-string punctuation class is not directly pinned (Informational, test coverage; R-P4C-01)

S5-15 exercises case (`Weird Lang` → `weirdlang`), spaces and the empty fallback (`text`), but not the
`[a-z0-9_+.-]` deletion rule for other punctuation. A temp mutant that lowercases and strips only
whitespace (leaving `!`, for example) passes the entire P4-C spec **16/16**. The shipped
`normalizeFenceLanguage` deletes every disallowed character correctly, and the app’s reachable
language model is canonical (load/import normalize), so this is not a user-visible defect. It is the
residual R-P4C-01 the record already notes. Recommendation: add a synthetic `Weird!Lang` (or
`foo!bar`) option to S5-15 when the row is next touched, asserting the sanitized token. Informational,
non-blocking; no application change is required for P4-C.

### AUD-P4C-02 — The test-side extractor cannot distinguish a fenced block inside a Markdown cell (Informational, test limitation)

`extractFencedBlocks` treats any top-level line matching ``^(`{3,})([A-Za-z0-9_+.-]*)$`` as an opening
exported fence. A legitimate Markdown cell containing a fenced code block is emitted verbatim by the
app (independently verified), but the extractor would count that block and make S5-14’s
`toHaveLength(0)` fail if such a fixture were added. This is the QA-P4C-03 limitation, already
documented in the spec; it is test-side only and does not affect the app. Recommendation: if a future
fixture embeds a fenced Markdown block, parse by export structure rather than scanning all
fence-looking lines. Informational, non-blocking.

No other application or gate defect was found. The R-P4C-01 survivor is informational rather than
actionable for P4-C: the app code is correct, no user-reachable input exercises punctuation, and the
pinned rule is documented; adding the one synthetic value is a future test-strength improvement.

---

## 7. QA/QC closure review (QA-P4C-01/02/03 and R-P4C-01)

| Item | Status | Independent evidence |
| --- | --- | --- |
| QA-P4C-01 (S5-15 did not test normalization) | **CLOSED** | S5-15 drives the real select to `Weird Lang` and empty, asserting `weirdlang` and `text`; the independent lowercase-only mutant and the pre-P4-C control fail S5-15 4/4. |
| QA-P4C-02 (S5-14 not byte-exact) | **CLOSED** | S5-14 now asserts `md === '# phase4c.nb\n\n' + source + '\n\n'` with Unicode, trailing spaces/newlines and zero extracted fences; escape/extra-newline mutants fail 4/4. |
| QA-P4C-03 (test-side reader limitation) | **CLOSED (noted)** | The limitation comment is present; the reader remains test-only; the app emits embedded Markdown fences verbatim. |
| R-P4C-01 (punctuation-only filter survives) | **Informational, retained** | Whitespace-only-strip mutant survives 16/16; app normalizer deletes punctuation correctly; recorded as AUD-P4C-01. |

The amended QA report’s PASS is supported. No QA finding is reopened; R-P4C-01 is not an application
defect and does not block P4-C.

---

## 8. Evidence

All P4-C/P4-B suites and the full matrix were run sequentially with `--workers=4`; no suites overlapped.

| Check | Command | Independently observed result |
| --- | --- | --- |
| P4-C matrix | `npx playwright test tests/phase4-c-markdown.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **16/16 passed** — 8 Chromium, 8 Firefox; 8 `file://`, 8 `http://`; each row 4/4 |
| Negative control | Same spec with `NB_APP_PATH=%TEMP%\opencode\notebook-studio-pre-p4c.html` | **12 failed / 4 passed** — S5-13/15/16 fail 4/4; S5-14 passes 4/4 |
| P1 import + persistence | `npx playwright test tests/phase1-import.spec.js tests/phase1-persistence.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **232/232** — 116 Chromium, 116 Firefox; 116 `file`, 116 `http` |
| P2-A security + strengthening | `npx playwright test tests/phase2-security.spec.js tests/phase2-qa-strengthening.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **82/82** — 41 Chromium, 41 Firefox; 40 `file`, 40 `http`, 2 static |
| P3-F static guards | `npx playwright test tests/phase3-f-static-guards.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **6/6** — 3 Chromium, 3 Firefox |
| P4-A regression | `npx playwright test tests/phase4-a-format.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **36/36** — 18 Chromium, 18 Firefox; 18 `file`, 18 `http` |
| P4-B regression | `npx playwright test tests/phase4-b-jupyter.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **28/28** — 14 Chromium, 14 Firefox; 14 `file`, 14 `http` |
| Full committed matrix | `npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list` | **600/600** — 300 Chromium, 300 Firefox; 294 `file`, 294 `http`, 12 static; 6.4 min |
| Stability | `npx playwright test tests/phase4-c-markdown.spec.js --project=chromium --project=firefox --repeat-each=5 --workers=4 --reporter=list` | **80/80** — 40 Chromium, 40 Firefox; 40 `file`, 40 `http` |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2/2** on the clean retry; two earlier attempts hit only external Google-Fonts/DNS console noise, no assertion failure |
| Test list | `npx playwright test --list` | **600 tests in 15 files** |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK (184,029 chars)** |
| Spec parse | `node --check tests/phase4-c-markdown.spec.js` | **OK** |
| Whitespace | `git diff --check 8a01dfb..HEAD` | **clean** |

The P4-C matrix and control counts are exact. The negative control produced the documented 12/4
classification with assertion failures for fence length / raw info string, not timeouts. No timeout or
environment noise was counted as a control pass.

---

## 9. Gate G4 status

**Gate G4: NOT DECLARED.**

P4-C contributes evidence only for the G4 format/round-trip clause as it concerns Markdown:

- adaptive fences preserve embedded backtick runs and exact code text (S5-13/S5-16);
- Markdown cells are emitted verbatim (S5-14);
- the info string is normalized and the rule is pinned (S5-15, Addendum D);
- the negative control and mutants show the fence/exactness work is non-vacuous.

The remaining G4 clauses are not implemented or evidenced by P4-C:

- **P4-D** — Studio Bus v2 and at-most-once cross-studio delivery;
- **P4-E** — failure/retry UX and HTML reopen safety;
- **P4-F** — live-app static identity guard, final documentation and final evidence package.

The `%TEMP%` cross-studio comparison draft is not committed and was not treated as evidence. G4 is
declared only by the independent auditor after all P4-A..P4-F batches and the full Gate G4 evidence
exist. This report is a P4-C decision, not a Gate G4 declaration.

---

## 10. Repository state and deliverable

- HEAD `21d54c4b0617a4a4124cf4c6204891cea85ad5fc`; app blob `4991bdc5...`; SHA-256
  `16FC7C46...`; 227,227 bytes / 5,668 CRLF / 5,669 lines, re-verified after all runs and mutants.
- Pre-P4-C control blob `6b8e5258...` re-verified before and after the control run.
- Working tree clean before this report; the only change made by this review is this report,
  committed alone with the message
  `Audit (independent): Phase 4 P4-C decision and G4 evidence status`.
- No app, test, handoff, record, cycle-log, QA report, prior report or fixture was modified; nothing
  was pushed, merged, reset, cleaned, stashed or switched.

**P4-C: PASS (approved with non-blocking findings AUD-P4C-01/02). Gate G4: NOT DECLARED.**

---

## Addendum (2026-12-04) — AUD-P4C-01 closure on `e1734f7`

**Amended P4-C decision: PASS. Gate G4: NOT DECLARED.** The coder remediated the punctuation-coverage
recommendation in AUD-P4C-01. I reviewed `e2b36cc` ("Phase 4 P4-C auditor remediation: punctuation
probe closes AUD-P4C-01"), its documentation correction `e1734f7` ("Docs: correct P4-C
punctuation-probe wording and note R-P4C-02") and QA closure `5c38901`, all on top of `d82835c` (this
decision) and `21d54c4` (P4-C). `git show --stat e2b36cc` changes four files (spec +14, handoff,
record, cycle log); `git show --stat e1734f7` changes three documentation files; `5c38901` changes only
the QA report. `git diff ca280b3..HEAD -- scripts/notebook-studio.html` is empty; the app remains blob
`4991bdc5844e6858b0eb875545e517f6e01d699d`, SHA-256
`16FC7C46AA2B000BC7DF7D2BE5C366C7F9F5F9B7C0D3F206CA998E34596C312D`, 227,227 bytes / 5,668 CRLF /
5,669 lines. The working tree was clean at the start and end.

### A1. Remediation diff review

`tests/phase4-c-markdown.spec.js` adds 14 lines to S5-15. After the existing `Weird Lang` and empty
probes, the real language `<select>` is driven to a synthetic `C++ (legacy)` option and the export must
produce `c++legacy`: the allowed `+` is kept, while the space and parentheses are deleted. This directly
exercises punctuation deletion rather than only case/whitespace. The handoff Addendum D was corrected to
state that the probe pins the allowed `+` and the deletion of spaces/parentheses, and that `.`, `-` and
`_` are **not** exercised by this synthetic value (R-P4C-02). The record §3.8/§3.9 and cycle log record
the closure and R-P4C-02 consistently.

### A2. Independently reproduced closure evidence

| Check | Result |
| --- | --- |
| S5-15 targeted | **4/4 passed** (2 Chromium, 2 Firefox; 2 `file`, 2 `http`) |
| P4-C matrix | **16/16** (8 Chromium, 8 Firefox; 8 `file`, 8 `http`); each row 4/4 |
| Negative control (`6b8e5258...`, byte-exact P4-B app) | **12 failed / 4 passed** — S5-13/15/16 fail 4/4; S5-14 passes 4/4; no timeout counted as a pass |
| Full matrix | **600/600** at `--workers=4` (300 Chromium, 300 Firefox; 294 `file`, 294 `http`, 12 static; 6.5 min) |
| Rollback | **2/2** on the clean retry; earlier attempts hit only external Google-Fonts/DNS console noise, no assertion failure |
| Test list / inline / spec parse / diff check | **600 in 15 files** / **OK (184,029 chars)** / **OK** / **clean** |
| App identity after all work | blob/SHA/bytes/CRLF/lines unchanged from §1 |

### A3. Mutant verification and finding status

Two app copies were built in `%TEMP%` and run through `NB_APP_PATH`; the repository blob was re-verified
afterwards.

| Mutant | Change | Result |
| --- | --- | --- |
| Whitespace-only strip | Lowercase/trim and delete only whitespace | **S5-15 fails 4/4** — the punctuation survives and the `c++legacy` assertion fails |
| Allowed class without `+` | Keep `a-z0-9_.-` but not `+` | **S5-15 fails 4/4** — emits `clegacy` instead of `c++legacy` |

- **AUD-P4C-01 (Informational, punctuation coverage): CLOSED.** The `C++ (legacy)` probe makes the
  allowed `+` and the deletion of spaces/parentheses load-bearing; both independent mutants fail S5-15
  4/4. No app change was needed.
- **AUD-P4C-02 (Informational, test-side reader): remains documented.** The extractor still cannot
  distinguish a fenced block embedded inside a Markdown cell; the app emits such Markdown verbatim and
  correctly, and the limitation comment remains. No app or gate defect.
- **R-P4C-02 (Informational, unusual punctuation): remains documented.** The probe does not exercise
  the literal `.`, `-` or `_` of the allowed class. Addendum D and the record’s R-P4C-02 note now say
  this explicitly and do **not** claim those characters are pinned. One wording phrase in record
  §3.9 (“the full character class load-bearing for `+`, spaces and parentheses”) is slightly broad;
  the immediately following R-P4C-02 bullet qualifies it correctly. This is documentation-only and
  does not affect the closure.

### A4. Amended decision

**P4-C: PASS (amended; AUD-P4C-01 CLOSED; AUD-P4C-02 and R-P4C-02 remain Informational and
documented). Gate G4: NOT DECLARED.** P4-D, P4-E and P4-F remain; this addendum amends the P4-C
decision only and is not a Gate G4 declaration.

**Commit:** the only repository change in this amendment is this decision document, committed alone as
`Audit (independent, amendment): Phase 4 P4-C AUD-P4C-01 closed`. No push, merge, reset, clean, stash
or switch.
