# Notebook Studio — Phase 1 follow-up batch handoff

Prepared December 2, 2026 (orchestrator → coder).
Repository: `C:\Git\notebook_studio`, branch `wp/phase1`.
Starting point: `54f6c1f684f4b50ab6e001528013493164ca35e9` (Phase 1 closed, G1 approved on `c5554e2`).
This batch closes the non-blocking follow-ups in
`docs/audit/Notebook_Studio_Phase1_Auditor_Decision_AUD1.md` §6, plus one user-directed behavior change
(§6.3). It is **not** Phase 2: no sanitization, iframe isolation, execution-engine, Studio Bus protocol or
output-persistence work.

## 0. Binding constraints

- Single-file HTML distribution; no new dependencies; no build step.
- Do **not** modify `notebook_studio_remediation_plan.md`, `tests/fixtures/rollback-baseline.html`,
  `docs/audit/Notebook_Studio_Phase1_Auditor_Decision*.md`, or any prior QA/QC report.
- Do **not** change storage key names, the Studio Bus transfer contract, or add output persistence.
- Do **not** weaken, skip, delete or relax an existing assertion to get green. New behavior changes may
  require *adding* assertions; only the close-prompt wording assertion may be updated if genuinely needed
  (the message must still contain `unsaved changes` so N1-15 keeps passing unchanged).
- Do **not** push, merge, open a PR, reset, clean, stash or switch branches.
- Tests use fresh browser contexts and synthetic fixtures only; never clear real browser storage.
- Every app change needs real-UI coverage. Labeled API-boundary doubles are allowed only for OS pickers,
  writable, and storage denial (the existing `tests/helpers.js` doubles).
- Keep the app's IIFE closed: no new `window.*` test hooks.

## 1. Required change F1 — per-notebook unsaved-to-file tracking (behavior change)

**Problem (auditor §6.3, user-approved change).** The close prompt is tied to the global `stateDirty`
flag, which the 650 ms autosave clears. Closing a tab ~1.2 s after an edit therefore does not prompt and
removes the notebook (and its already-autosaved text) from browser storage.

**Required semantics.** Track, per notebook, whether it has changes made in this session that were never
saved to a `.nb` file. Closing such a notebook prompts, whether it is active or inactive, regardless of
the global browser-save flag. The flag survives reload (persisted additively in the workspace payload).
Only a full notebook save/download clears it; Markdown/HTML/`.ipynb` exports do **not** (they are not a
restorable notebook) — document this.

Implementation sketch (adjust names/locations as the code requires, keep the semantics):

1. Add `const unsavedNotebookIds = new Set();` next to the other state variables.
2. `recordChange()` adds `activeNotebookId` to the set (in addition to setting `stateDirty`).
3. `saveState()` payload gains an additive top-level field
   `unsavedNotebookIds: notebooks.filter(n => unsavedNotebookIds.has(n.id)).map(n => n.id)`.
   Keep `schemaVersion: 1`; this is an additive optional field, not a version bump.
4. `loadState()` restores the set after `notebooks`/`activeNotebookId` are assigned:
   only string ids that exist in the loaded notebooks; ignore non-arrays/garbage. The repair path uses the
   same restore. Recovery mode (unusable payload) loads a fresh workspace with an empty set.
5. `closeNotebook(id)`:
   - prompt when `unsavedNotebookIds.has(id)` — remove `isActive && stateDirty` from the condition;
   - message must contain `unsaved changes` and must say the changes are not saved to a file and that
     closing removes the notebook from the workspace and browser storage;
   - on removal, delete the id from the set (before `saveState()`).
6. Clear the flag only on a delivered notebook save:
   - `downloadNotebookBackup()` — clear the active notebook's id after initiating the download;
   - `saveNotebookNativeOrFallback()` — clear the captured `notebookId` on a successful native write and on
     the download-fallback paths, but **only when the delivered snapshot is current**
     (`editSerial === serialAtSnapshot`); the no-native synchronous download path always clears;
   - `reportNativeSaveOutcome(serialAtSnapshot, handleName, notebookId)` — clear only when
     `editSerial === serialAtSnapshot` (newer edits during a pending write keep the flag);
   - do not clear on `exportHtml` / `exportIpynb` / `exportMarkdown`.
7. New, imported and demo notebooks are clean (no set entry). An id collision on state-shaped import is
   acceptable; document it.
8. Keep `stateDirty`, the status text and the autosave/flush behavior exactly as they are. The status may
   legitimately say `Saved to browser` while the close flag is set; the prompt wording explains the
   difference.

**Existing rows that must keep passing unchanged:** N1-15 (cancel keeps notebook, edits, active selection,
storage; prompt contains `unsaved changes`), N1-16 (accept removes and persists), N1-17 (closing an
**unedited** inactive notebook is silent and preserves the active edits), AUD-1 recovery close-inactive.

## 2. Required change F2 — UI route to clear a `reason: 'repaired'` envelope (auditor §6.1)

`loadState()` preserves a partially repaired payload under `np_notebook_state_recovery` with
`reason: 'repaired'` but sets no `recoveryInfo`, so `registerRecoveryCommands()` registers nothing and the
envelope can only be removed through devtools.

Required:

- Add helpers to read a valid preserved envelope (`type === 'notebook-studio-storage-recovery'`, string
  `raw`, string `capturedAt`, string `reason`) and to:
  - **download** its exact `raw` bytes as `notebook-studio-storage-recovery-<stamp>.json`;
  - **clear** it after an explicit `window.confirm`, removing only `RECOVERY_KEY` (never
    `np_notebook_state`), with an honest toast.
- `registerRecoveryCommands()`:
  - `recoveryInfo` set → keep the existing two commands (download + discard), marked so they can be
    removed later;
  - otherwise, if a valid preserved envelope exists → register `Download preserved storage backup` and
    `Clear preserved storage backup`, also marked;
  - remove the marked commands from `COMMANDS` after a successful clear or after
    `discardRecoveryAndStartFresh()`, so the palette does not advertise dead actions.
- An unparseable/garbage `RECOVERY_KEY` value is treated as absent (documented; devtools only).

> **Correction (December 2, 2026 — remediation pass on `wp/phase1`, QA/QC I5-1):** the
> `Clear preserved storage backup` action is an **overwrite path**, not a key-only clear. After the
> explicit confirm it first saves the current repaired workspace **over** the stored browser payload
> (`np_notebook_state`); only a successful save removes the envelope — a browser-save failure keeps
> the envelope and reports honestly ("preserved backup kept"), and a failed envelope removal after a
> successful save is an honest partial success that keeps the palette commands. Without the overwrite,
> a reload repaired the same payload again and `preserveRecoveryPayload()` re-created the envelope
> with `reason: 'repaired'`, so the clear was not durable. Download first if the original raw is
> still needed. Covered by the updated real-UI row N1-37 (overwrite + reload durability).

## 3. Required change F3 — honest import toast in recovery mode (auditor §6.2)

In `applyImportedNotebooks`, `saveState()` returns `false` in recovery mode by design. The toast currently
says `browser save failed`. Required wording:

- persisted → `Opened notebook: <fileName>` (unchanged);
- `recoveryInfo` set → `Opened "<fileName>" — storage not written (recovery mode)`;
- otherwise → `Opened "<fileName>" in memory — browser save failed` (unchanged).

## 4. Required change F4 — honest failure if the editor→model sync throws (auditor §6.6)

`saveState()` currently calls `syncActiveEditorsToModel()` outside its `try`. Wrap that call in its own
`try/catch` that:

- keeps `stateDirty = true`, updates the status to dirty;
- logs an app error and shows a toast stating the editor contents could not be read and **nothing was
  saved** (do not claim a browser-save failure, do not claim success);
- returns `false` without touching `np_notebook_state`.

Leave the direct call sites (`switchNotebook`, `closeNotebook`, `loadStarterNotebook`, exports, native
save) propagating: aborting the user action visibly is preferable to a silent stale write. Add a short
comment saying so.

## 5. Required change F5 — close during a pending native write (auditor §6.7)

The force-save-as path currently does `fileHandles.set(notebookId, handle)` after the write even if the
notebook was closed while the write was pending, leaving a handle bound to a removed id. Required:

- bind the handle and apply the chosen name **only if** `notebooks.find(id)` still exists; otherwise
  `fileHandles.delete(notebookId)`;
- keep the write snapshot, the truthful toast and the browser persist unchanged.

## 6. Required change F6 — CI (auditor §6.4)

- Add `tests/phase1-rollback.spec.js` to the workflow's Playwright command.
- Add a short comment recording the deliberate matrix decision: committed acceptance matrix is Chromium +
  Firefox (handoff §9); WebKit is installed/runnable and supplementary, not part of CI.
- Do not change workflow triggers, Node setup, browser install list or artifact upload.

## 7. Required tests (real UI unless labeled)

Continue the `N1-` numbering. Each test runs in the existing Chromium+Firefox × `file://`+HTTP matrix.

Persistence (`tests/phase1-persistence.spec.js`):

- **N1-31a** close an edited tab **after** the autosave settled (status `Saved to browser`) → prompt
  appears exactly once; dismiss keeps the notebook, the edit, the active selection and storage.
- **N1-31b** same setup, accept → notebook removed, remaining notebook intact, storage updated.
- **N1-32** edit, autosave, then explicit toolbar Save (labeled no-picker double → download fallback) →
  download carries the edit; closing the saved notebook afterwards does **not** prompt.
- **N1-33** edit notebook A, switch to B, close **inactive** A → prompt appears exactly once; dismiss
  keeps both; accept removes A and leaves B's content intact.
- **N1-34** edit, autosave, reload → closing the edited notebook still prompts (flag persisted); assert
  the payload carries `unsavedNotebookIds` and a legacy payload without it loads clean.
- **N1-35** editor-read failure: real edit, patch the reachable
  `document.querySelector(...).CodeMirror.getValue` to throw (the same instance the app holds), let the
  autosave fire → status `Unsaved changes`, `np_notebook_state` byte-identical to before, toast says
  nothing was saved, app error count > 0, no pageerror; restore `getValue` afterwards.
- **N1-36** repaired envelope: seed a payload that repairs (one invalid cell dropped), assert
  `np_notebook_state_recovery` exists with `reason: 'repaired'` and `np_notebook_state` unchanged; run
  `Download preserved storage backup` → download bytes are exactly the seeded raw string.
- **N1-37** same seed: run `Clear preserved storage backup`, accept the confirm → recovery key removed,
  `np_notebook_state` byte-identical, and the palette no longer offers the command.

Import (`tests/phase1-import.spec.js`):

- **N1-39** recovery mode (corrupt `np_notebook_state`) + open a valid `.nb` through the labeled open
  double → toast contains `recovery mode` and does not contain `browser save failed`; the recovery key and
  corrupt raw are intact; the imported notebook is active.

Native save (`tests/phase1-persistence.spec.js`):

- **N1-38** Save As pending (labeled hold double) → close the active notebook → release → the notebook is
  not resurrected, no `chosen.nb` tab appears, storage holds only the remaining notebook, the toast still
  reports the disk save truthfully, no pageerror.

## 8. Documentation and evidence

- Update `docs/remediation/Notebook_Studio_Phase1_Implementation_Record.md`:
  - new §15 for this batch: change register, new identity (CRLF/LF bytes, SHA-256, line counts), test
    counts, commands and results, negative/regression notes, and the behavior change;
  - amend §11 to say the global-`stateDirty` close semantics were superseded by the per-notebook
    unsaved-to-file flag in this batch (keep the history, do not delete it);
  - update §10 (user-visible changes) with the new close-prompt semantics, the repaired-backup palette
    actions and the recovery-mode import wording;
  - update §9 (unrun items): CI still not executed locally, WebKit still supplementary, real OS pickers
    still automation-unverifiable, Pyodide/SQL/CDN unchanged.
- Update `docs/remediation/Notebook_Studio_Cycle_Log.md` with the follow-up batch entry.
- Add `docs/audit/Notebook_Studio_Phase1_Followup_QAQC.md` only if you are the QA role; the coder must not
  write QA/auditor verdicts.
- Record the final identity exactly as measured from the working file.

## 9. Verification commands (run and record exact output)

```
npx --no-install playwright test tests/phase1-persistence.spec.js tests/phase1-import.spec.js --project=chromium --project=firefox
npx --no-install playwright test tests/phase1-rollback.spec.js --project=chromium --project=firefox
npx --no-install playwright test --list
npx --no-install playwright test tests/phase1-persistence.spec.js --grep "N1-31|N1-32|N1-33|N1-34|N1-35|N1-38" --repeat-each=5
node tests/check-inline-syntax.mjs
git status --short
git hash-object scripts/notebook-studio.html
```

Expected: zero failures; rollback 2/2; the stability run green; inline syntax OK; clean tree after commit.
Classify anything blocked as blocked, never as passed.

## 10. Acceptance for this batch

1. Every F1–F6 change is implemented as above and covered by the named rows.
2. The full Chromium+Firefox matrix on both origins is green, including every pre-existing row.
3. N1-15/16/17 and AUD-1 are unchanged and still green.
4. No storage-key, transfer-contract, output-persistence, Phase 2 security or execution-engine change.
5. Identity and evidence are accurate and reproducible by an independent reviewer.
6. Nothing is pushed or merged.

Independent QA/QC then auditor review follow; do not declare acceptance yourself.
