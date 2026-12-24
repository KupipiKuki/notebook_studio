# Notebook Studio — Phase 4 P4-F independent auditor decision and Gate G4 declaration

Auditor: independent (spawned reviewer; not the P4-F coder, QA/QC reviewer or prior-phase auditor). Date:
2026-12-04. Repository `C:\Git\notebook_studio`, branch `wp/phase1`, HEAD
`cc563b57fc7f7ecf7285c6bd4f08144beff92a40` ("Phase 4 P4-F QA follow-up: reject NOT DECLARED as
affirmative (QA-P4F-06)"), on top of `a2acb13` (QA closure), `633a6e6` (QA remediation), `ef2457d`
(QA report), `f9fec76` (P4-F) and the P4-E auditor decision `fea7359`. origin/wp/phase1 is `b2883f5`
(Phase 3 pushed). The working tree was clean at the start and end of the audit; the only repository
change made by this review is this report.

Governing documents read, not modified: `notebook_studio_remediation_plan.md` §7 and Gate G4 (blob
`9941b6ba...`, LF SHA-256 `0ADF8954...`, 35,867 LF bytes); `docs/remediation/Notebook_Studio_Phase4_Handoff.md`
§10 and §13; `docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md` §5.9/§6;
`docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md` (Addenda A/B);
`docs/security/Notebook_Studio_Trust_Model.md` §6; `docs/audit/Notebook_Studio_Phase4F_QAQC.md`
(including the amended PASS); the P4-F cycle-log entries; and the P4-A..P4-E auditor decisions.

**P4-F decision: APPROVE / PASS.** The three final guards are green, the full committed matrix is
green at four workers, the final package and stability/rollback/list/inline evidence are complete, and
the documentation accurately records the tested boundaries and limitations. No application change was
made in P4-F; the app is the P4-E final blob. The two findings are informational guard-depth notes.

The gate is declared by this decision. The exact scope and limitations are stated below. This is the
independent-auditor declaration; the record’s §6.8 status line must be changed to
the declared marker in the coder’s follow-up so the committed static guard matches this decision.
Until that one-line alignment is committed, S5-29 intentionally fails by design.

---

## 1. Final identity and package

| Item | Independently verified value |
| --- | --- |
| HEAD | `cc563b57fc7f7ecf7285c6bd4f08144beff92a40` |
| App git blob (`git hash-object` and `HEAD:scripts/notebook-studio.html`) | `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` |
| App SHA-256 (CRLF working tree) | `7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145` |
| Bytes / CRLF / lines | **241,891 / 6,047 / 6,048** |
| P4-E baseline | `fea7359`; same app blob/SHA; `git diff fea7359..HEAD -- scripts/notebook-studio.html` is empty |
| Plan | git blob `9941b6ba12fc6423a3ec81a530c97ac72ac964fc`; LF SHA-256 `0ADF89542ACF3B9CDE0EEBD7C94542668CFA3CE1C8CD748B4F84DEF442A17B74`; 35,867 LF bytes; `git diff b2883f5..HEAD -- notebook_studio_remediation_plan.md` empty |
| Pinned peers | Markdown Studio `92b635c2...` (blob `567402aa...`, SHA `759C2A95...`); Notepad Studio `690cfc8e...` (blob `5c30b632...`, SHA `CD5B49DF...`) |

The final app is unchanged from P4-E. The P4-F commit set changes only the static guard, the Phase 4
trust-model section, the implementation record, the cycle log and the QA report. No app, storage key,
schema, export content, import parser, renderer, P3 lifecycle or Studio Bus change was introduced in
P4-F. No prior P4-A..P4-E QA/audit report was modified; the only audit file changed after `f9fec76` is
the P4-F QA report’s own QA addendum.

---

## 2. Final package evidence

All suites ran sequentially at `--workers=4`; no suites overlapped.

| Check | Command | Independently observed result |
| --- | --- | --- |
| Static guards | `npx playwright test tests/phase4-f-static-guards.spec.js --project=chromium --project=firefox --workers=4 --reporter=list` | **6/6 passed** — 3 tests × Chromium/Firefox |
| Full committed matrix | `npx playwright test --project=chromium --project=firefox --workers=4 --reporter=list` | **670/670 passed** — 335 Chromium, 335 Firefox; 326 `file`, 326 `http`, 18 static; 7.3 min |
| Stability | `npx playwright test tests/phase4-f-static-guards.spec.js --project=chromium --project=firefox --repeat-each=5 --workers=4 --reporter=list` | **30/30 passed** |
| Rollback | `npx playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox --reporter=list` | **2/2 passed** |
| Test list | `npx playwright test --list` | **670 tests in 18 files** |
| Inline syntax | `node tests/check-inline-syntax.mjs` | **OK (198,697 chars)** |
| Spec parse | `node --check tests/phase4-f-static-guards.spec.js` | **OK** |
| Whitespace | `git diff --check b2883f5..HEAD` | **clean** |

The full matrix includes all runtime rows S5-01..S5-27, the P4-F guards, the P1/P2/P3 suites, the
rollback row and the earlier batch matrices. The batch matrices/controls were independently reproduced
in the P4-A..P4-E auditor decisions: P4-A 36/36 and control 20/16; P4-B 28/28 and control 28/28
failed; P4-C 16/16 and control 12/4; P4-D 24/24 and control 24/24 failed; P4-E 40/40 and control
20/20. The full 670 matrix re-runs those runtime rows on the frozen app.

Pre-P4-F QA first-pass evidence (666/670 with four Firefox 60 s CodeMirror boot timeouts and no
assertion failures) is recorded as environmental; the clean reruns above are the accepted final
package. Timeouts were never counted as passes.

---

## 3. Guard integrity / falsification

The committed static guard was run clean first (6/6). Each temporary mutation was applied to tracked
files, the relevant guard was run, and the file was restored with `git checkout --`; the tree and app
blob were re-verified clean afterwards.

| Mutation | Observed | Result |
| --- | --- | --- |
| Corrupt only the §6.4 final app byte count (`241,891` → `241,892`) | S5-29 **2/2 failed** (2 failed / 4 passed in the full guard) | Caught |
| Append a line-start affirmative G4 status with no auditor decision document | S5-29 **2/2 failed** | Caught |
| Corrupt a pinned peer SHA-256 in the protocol document | S5-29 **2/2 failed** | Caught |
| Temporary decision containing the negative status and record’s pending status | S5-29 **2/2 passed** | Correctly not treated as a declaration |
| Convert the plan working tree from CRLF to LF (content/blob unchanged) | static guards **6/6 passed** | Line-ending-independent pin verified |
| Temporary positive path: record status marked declared plus the decision declaration | S5-29 **2/2 passed** | Declaration path verified |

These results confirm the QA-P4F-01..05 survivors are closed, QA-P4F-06’s negative-decision false
positive is fixed, and the plan pin is content-addressed. After this decision is committed, the record’s
single record status marker must be aligned to the declared form; that is the expected coder follow-up and
is the only reason S5-29 will fail in the interim.

---

## 4. Gate G4 map

**Format round trips preserve all documented fields.** S5-02 (JSON/`.nb` exact round trip), S5-11
(Jupyter source/language/cellId/executionCount/text-PNG), S5-16 (Markdown code text) and S5-09
(metadata) pass on both browsers/origins. The P4-A, P4-B and P4-C auditor decisions independently
reproduced the matrices, controls, stability and mutants.

**Jupyter validation passes with documented polyglot limitations.** S5-07 validates exports against
the vendored official nbformat 4.4 schema with independent invalid fixtures; S5-09/S5-11 confirm
explicit polyglot metadata, supported text/PNG outputs and no false Python-equivalence claim. The
P4-B auditor decision reproduced the official-schema hash and the negative/positive fixtures.

**Cross-studio messages are delivered at most once per receiver across focus/broadcast/restart.** S5-19
(two tabs/focus/broadcast), S5-20 (ack/retry), S5-21 (restart/expiry/processed TTL) and S5-22 (v1/v2
compatibility) pass; the protocol Addendum A live v1 Notepad probe reproduces one tab, exact content,
`Queued for NOTEPAD (not yet acknowledged)`, unchanged focus replay and an empty queue. The P4-D
auditor decision independently reproduced the S5-19 stress and the two-tab processed-replay probe.

**Fail/retry states are accurate.** S5-18 checks `Sending …` / `Delivered` / `Queued…`; S5-20 checks
recovery and retry; S5-23..S5-27 check export, clipboard, picker, save and incompatible-format
failures. The P4-E auditor decision independently reproduced the 40/40 matrix, control classification,
mutants and the hostile HTML reopen.

**Export fidelity and safe snapshots.** S5-01/S5-05 prove the committed-only JSON/`.nb` snapshot and
no storage write; S5-08 proves committed text/PNG/table/HTML-preview output mapping; S5-23c reopens the
exported HTML with zero scripts/iframes and hostile text as text. The P4-A/P4-B/P4-E decisions
independently reproduced these properties.

**No regressions / frozen single file.** The 670/670 full matrix, P1/P2/P3 suites, rollback 2/2,
S5-28 source/guard checks and the final app identity evidence all pass; the plan is unchanged and the
app remains one HTML file.

---

## 5. Documentation review and limitations

The Phase 4 trust-model §6 and record §5.9/§6 are consistent with the implementation after the QA
fixes: document format, Jupyter limits (including the import-only decoded 2 MiB PNG cap and export
data-URL shape validation), Markdown exactness/lossiness, Studio Bus v2 scope/ack/dedupe, failure UX
and non-guarantees. The protocol Addenda A/B match the pinned peer files and the live probe. No
unimplemented behavior is claimed.

Limitations carried into this declaration:

- **Same-origin Studio Bus only:** channel, queue and state are per origin; the claim/settle protocol
  is best-effort localStorage (no CAS) within one origin/browser profile, not a distributed guarantee.
  Cross-app delivery requires loopback HTTP; `file://` cross-file delivery is not guaranteed. A v1 peer
  never acks; it consumes the shared queue entry while the sender truthfully remains
  `Queued… (not yet acknowledged)`.
- **Download/UI limits:** a browser-level silent download block is undetectable; real OS
  picker/permission UX, real Pyodide/matplotlib/sql.js, CDN-denied operation and WebKit/cross-browser
  profiles are outside the matrix. The P4-E informational findings remain: a native disk-save success
  with a browser-persist failure still reports the disk success; some anchor/clipboard throw branches
  are handled but not directly pinned by a committed row.
- **Markdown/Jupyter limits:** Markdown is a documented lossy interchange (no cell identity/metadata;
  CodeMirror normalizes CRLF to LF); Jupyter support is text/PNG only, with tables flattened, Markdown
  output flattened and HTML/CSS previews represented by a note. The P4-C R-P4C-02 coverage note
  (literal `.`, `-`, `_` not exercised by the synthetic info-string probe) remains informational.
- **Persistence:** no output is persisted or restored; running cells export no output and a null count.
  The P4-A/P4-B informational findings (failed-run count semantics, comparative round-trip coverage)
  are documented and do not affect the tested contract.
- **P4-F guard depth:** S5-30 row coverage is a textual presence check by design; S5-28’s “exactly one
  new key” is scoped to the documented `gemini_studio_*` keys plus the six expected literals, so an
  unrelated new storage key would not be caught. These are guard-depth/residual notes, not behavior
  defects; the runtime rows and full matrix carry the behavior.

The decision declares the gate for the tested scope, not for untested browsers/environments or for the
listed non-guarantees.

---

## 6. Findings

### AUD-P4F-01 — S5-28’s “exactly one new key” is not an exhaustive storage-key set (Informational, guard depth)

S5-28 checks the exact three `gemini_studio_*` names and the six documented literals (including
`np_notebook_state`, recovery, theme, layout and the queue/state keys), but it does not enumerate every
`localStorage` key. An unrelated new key would therefore survive the guard. The current key set matches
the trust model and no extra key is present; this is a guard-depth note, not a P4-F behavior defect.
The runtime storage behavior and the documented key set remain correct.

### AUD-P4F-02 — S5-30 row coverage is textual; the runtime rows remain the behavior authority (Informational)

S5-30 confirms every `tests/phase4-*.spec.js` is free of skip/only/fixme/fixed sleeps and that each
`S5-01..S5-30` token appears somewhere in the Phase 4 specs. It does not prove each row has a live
assertion. The full 670 matrix and the P4-A..P4-E auditor decisions provide the runtime evidence; the
record §6.9 documents this design. No application or gate defect.

### AUD-P4F-03 — The record status line is the one required post-decision alignment (Informational, handoff)

The coder’s §6.8 line still carries the pre-declaration pending status. This decision declares the
gate; the coder must change that line to the declared marker in the follow-up.
The temporary positive-path guard run with that line and this declaration passed 2/2. This is the
expected handoff action, not a finding against P4-F.

No blocking finding was found. The final package, guards, docs and batch decisions support approval.

---

## 7. P4-F QA closure

QA-P4F-01..05 are closed by the amended QA report and the final guard:

| QA finding | Status | Independent check |
| --- | --- | --- |
| QA-P4F-01 coder-side G4 declaration accepted | **CLOSED** | A line-start affirmative G4 status without a decision fails S5-29 2/2; the negative decision path passes 2/2. |
| QA-P4F-02 record-wide identity / CRLF plan pin | **CLOSED** | Corrupt only §6.4 identity fails S5-29 2/2; LF-converted plan passes 6/6. |
| QA-P4F-03 Jupyter PNG export wording | **CLOSED** | Trust §6.2 now says the decoded 2 MiB cap is import-only; export validates the data-URL shape. |
| QA-P4F-04 v1-peer queue wording | **CLOSED** | Trust §6.4/record state the v1 peer consumes the queue entry while the sender remains unacknowledged. |
| QA-P4F-05 guard row breadth | **CLOSED/NOTED** | S5-28 exact `gemini_studio_*`/picker markers and S5-29 peer SHA pins are present; S5-30 textual coverage remains documented. |
| QA-P4F-06 negative decision misread | **CLOSED by `cc563b5`** | A decision containing the negative status and a record pending status passes 2/2; a positive decision requires the record to be `DECLARED`. |

---

## 8. Decision

**P4-F: APPROVE / PASS.**

Gate G4: DECLARED

**Scope:** the shipped single-file app blob `f14f598afc68fb8b9085663f5de7979bb2c2b7bc` / SHA-256
`7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145`, Chromium and Firefox on
`file://` and loopback HTTP, all committed rows S5-01..S5-30, the 670-test full matrix, the final
static guards, the batch matrices and pre-batch controls, stability, rollback, the pinned peer
comparison and the live v1-peer probe. The declaration carries the limitations in §5 and the
informational findings above.

**G4 is declared only for this tested scope.** It is not a claim about WebKit, cross-browser profiles,
silent browser download blocking, real OS picker/permission UX, CDN-denied operation, distributed
cross-origin delivery, or any behavior outside the documented boundary.

---

## 9. Repository state and deliverable

- HEAD `cc563b5...`; app blob `f14f598a...`; SHA-256 `7733AD4A...`; 241,891 bytes / 6,047 CRLF /
  6,048 lines. Plan blob/SHA and final identity re-verified; working tree clean before this report.
- The only change made by this review is this report, committed alone with the message
  `Audit (independent): Phase 4 P4-F decision and Gate G4`.
- No app, test, tool, handoff, record, protocol, cycle-log, prior QA report or fixture was modified;
  nothing was pushed, merged, reset, cleaned, stashed or switched.

**P4-F: APPROVE / PASS. The gate is declared.**

---

## Addendum (2026-12-04) — AUD-P4F-03 record-status alignment on `6d05847`

**AUD-P4F-03: CLOSED. The declaration remains in force with the same scope.** AUD-P4F-01 and
AUD-P4F-02 remain informational guard-depth notes. I reviewed commit
`6d05847c1a3d195fc9cf62a3d5c05f248a14af48` ("Docs: Gate G4 declared by the independent auditor; align
record and trust model") on top of `3527595` (this decision) and `cc563b5`. `git show --stat 6d05847`
changes only the cycle log, implementation record and trust model; `git diff 3527595..HEAD -- scripts
tests` is empty. The shipped app remains blob
`f14f598afc68fb8b9085663f5de7979bb2c2b7bc`, SHA-256
`7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145`, 241,891 bytes / 6,047 CRLF /
6,048 lines. The working tree was clean at the start and end.

### A1. Documentation alignment

- Record §6 header and §6.8 now record the auditor declaration and decision `3527595`; §6.8 carries
  exactly one record status marker and states the same scope and carried limitations.
- Trust-model §6.7 names the independent auditor, the decision file/commit `3527595`, the committed
  Chromium + Firefox (`file://` + loopback HTTP) matrix, all rows S5-01..S5-30, the 670-test package
  and controls, and the scope limits in the decision.
- The plan is unchanged (blob `9941b6ba...` / LF SHA-256 `0ADF8954...` / 35,867 LF bytes). No
  P4-A..P4-E auditor or QA report was modified; the only audit-tree change after `f9fec76` is the
  expected P4-F QA report addendum and this decision amendment.

### A2. Post-decision verification

| Check | Result |
| --- | --- |
| Static guards (S5-28..30) | **6/6 passed** on the declared path |
| Full matrix | **670/670** clean prior on the identical app blob; the post-decision attempt was **666/670** with only four Firefox 60 s CodeMirror boot timeouts (P4-B S5-09/S5-12, no assertion failures), not counted as passes |
| Stability | **30/30** clean prior |
| Rollback | **2/2** |
| `--list` / inline / spec parse / diff check | **670 in 18 files** / **198,697 chars** / **OK** / **clean** |

No application, test, tool, handoff, record, protocol, cycle-log, QA report or fixture was modified by
this amendment; nothing was pushed, merged, reset, cleaned, stashed or switched.

### A3. Amended decision

**P4-F: APPROVE / PASS (amended; AUD-P4F-03 CLOSED; AUD-P4F-01/02 remain informational). The gate
declaration remains in force with the scope and limitations stated in §5/§8.** P4-A..P4-F are complete;
the remaining Phase 5/6 work is outside this declaration.

**Commit:** `Audit (independent, amendment): Phase 4 G4 status alignment closed`. No push, merge, reset,
clean, stash or switch.
