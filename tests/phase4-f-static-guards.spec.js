// Phase 4 P4-F static guards (docs/remediation/Notebook_Studio_Phase4_Handoff.md §10).
// Origin-independent source/document guards. They run once per browser project and do
// not open the app; the runtime rows S5-01..S5-27 already cover behavior.

import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const appPath = path.resolve(repo, 'scripts', 'notebook-studio.html');
const testsDir = path.resolve(repo, 'tests');
const docs = path.resolve(repo, 'docs');
const PLAN_SHA256 = '0ADF89542ACF3B9CDE0EEBD7C94542668CFA3CE1C8CD748B4F84DEF442A17B74';
const PLAN_BLOB = '9941b6ba12fc6423a3ec81a530c97ac72ac964fc';
const PEER_MD_SHA = '759C2A95F27D576BD2D0979A8AA05AE471FB21BCC57113E0D70F529261C13139';
const PEER_NP_SHA = 'CD5B49DF8957C7FBFFBC0E05BEBF65BFEEF7E62846C56D9AE738FBD7688AA156';
// Phase 5 boundary: the Phase 4 record keeps the frozen G4 identity. Live-app
// identity is pinned by the Phase 5 static guard (S6-21/S6-22), so the Phase 4
// guard no longer fails merely because Phase 5 changed the shipped file.
const G4_BLOB = 'f14f598afc68fb8b9085663f5de7979bb2c2b7bc';
const G4_SHA256 = '7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145';
const G4_BYTES = '241,891';
const G4_CRLF = '6,047';
const G4_LINES = '6,048';

function read(rel) {
  return readFileSync(path.resolve(repo, rel), 'utf8');
}

function section(text, start, end) {
  const i = text.indexOf(start);
  if (i < 0) return '';
  const j = text.indexOf(end, i + start.length);
  return text.slice(i, j < 0 ? undefined : j);
}

function appIdentity() {
  const bytes = readFileSync(appPath);
  const sha = createHash('sha256').update(bytes).digest('hex').toUpperCase();
  const text = bytes.toString('utf8');
  const lf = Buffer.from(text.replace(/\r\n/g, '\n'), 'utf8');
  const blob = createHash('sha1')
    .update('blob ' + lf.length + '\0')
    .update(lf)
    .digest('hex');
  const comma = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return {
    sha,
    blob,
    bytes: comma(bytes.length),
    crlf: comma((text.match(/\r\n/g) || []).length),
    lines: comma(text.split(/\r\n|\n/).length),
  };
}

test.describe('phase4-f-static-guards', () => {
  test('S5-28 N05/N08/N09/N10/N12/N13/N17: Phase 4 source invariants are present', () => {
    const app = read('scripts/notebook-studio.html');

    // Document format v1 and the committed-only snapshot.
    expect(app).toContain("const NB_FORMAT = 'notebook-studio';");
    expect(app).toContain('const NB_FORMAT_VERSION = 1;');
    expect(app).toContain('function buildNotebookDocument(nb)');
    expect(app).toContain('function notebookDocumentError(parsed)');
    const docIdx = app.indexOf('function buildNotebookDocument(nb)');
    const docWindow = app.slice(docIdx, docIdx + 1000);
    expect(docWindow).toContain('format: NB_FORMAT');
    expect(docWindow).toContain('formatVersion: NB_FORMAT_VERSION');
    expect(docWindow).not.toContain('outputModel:');

    // Adaptive Markdown fences and the normalized info string.
    expect(app).toContain('function longestBacktickRun(content)');
    expect(app).toContain('function chooseMarkdownFence(content)');
    expect(app).toContain('function normalizeFenceLanguage(language)');
    expect(app).toContain('function exportMarkdownDocument(nb)');
    expect(app).toContain('Math.max(3, longestBacktickRun(content) + 1)');

    // Jupyter nbformat 4.4 builder/importer and the vendored-schema limits.
    expect(app).toContain('const JUPYTER_NBFORMAT = 4;');
    expect(app).toContain('const JUPYTER_NBFORMAT_MINOR = 4;');
    expect(app).toContain('const JUPYTER_MAX_PNG_BYTES = 2 * 1024 * 1024;');
    expect(app).toContain('function buildJupyterNotebook(nb)');
    expect(app).toContain('function buildJupyterOutputs(cell)');
    expect(app).toContain('function parseIpynbCells(parsed, fileName)');
    expect(app).toContain('function importJupyterOutputs(outputs, repairs, where)');
    expect(app).toContain('HTML/CSS preview omitted from .ipynb export (not portable)');

    // Studio Bus v2: schema, size/expiry/ack timings, one new key, v1-compatible ack.
    for (const marker of [
      'const BUS_SCHEMA_VERSION = 2;',
      "const BUS_STATE_KEY = 'gemini_studio_bus_state_v2';",
      'const BUS_MAX_CONTENT_CHARS = 100000;',
      'const BUS_MESSAGE_TTL_MS = 600000;',
      'const BUS_PROCESSED_TTL_MS = 604800000;',
      'const BUS_ACK_TIMEOUT_MS = 3000;',
      'const BUS_CLAIM_SETTLE_MS = 60;',
      'schemaVersion: BUS_SCHEMA_VERSION',
      'ackRequested: true',
      'function normalizeBusLanguage(raw)',
      'function deliverBusMessage(message)',
      'function confirmBusDelivery(message)',
      'function ackBusMessage(message)',
    ]) {
      expect(app, marker).toContain(marker);
    }
    expect(app).toContain("gemini_studio_bus");
    expect(app).toContain("'gemini_studio_transfer_queue_v1'");
    expect(app).not.toContain('gemini_studio_transfer_queue_v2');
    expect((app.match(/new BroadcastChannel\(/g) || []).length).toBe(1);
    expect(app).toContain("type: 'ack'");
    // The ack carries no targetApp, so a v1 receiver guard ignores it.
    const ackIdx = app.indexOf('function ackBusMessage(message)');
    const ackWindow = app.slice(ackIdx, ackIdx + 900);
    expect(ackWindow).toContain('receiverApp: STUDIO_APP');
    expect(ackWindow).not.toContain('targetApp');

    // Failure UX: one download contract, a clipboard catch, honest save fallback.
    expect(app).toContain('function downloadFile(content, filename, mimeType)');
    expect(app).toContain('return { ok: false, error:');
    expect(app).toContain('URL.revokeObjectURL(url)');
    expect(app).toContain('function reportDownloadOutcome(result, successMessage, label)');
    expect(app).toContain('function deliverSaveSnapshot(jsonStr, fileName, notebookId, serialAtSnapshot)');
    expect(app).toContain('function copyTextToClipboard(text, successMessage)');
    // QA-P4E-03: the HTML export language label is escaped too.
    expect(app).toContain('escapeHtml(cell.language.toUpperCase())');
    expect(app).toContain('showOpenFilePicker');
    expect(app).toContain('showSaveFilePicker');
    expect(app).toContain('AbortError');
    // Exactly the documented bus/queue state keys exist (no extra v2 key).
    const busKeys = Array.from(new Set(app.match(/gemini_studio_[a-z0-9_]+/g) || [])).sort();
    expect(busKeys).toEqual([
      'gemini_studio_bus',
      'gemini_studio_bus_state_v2',
      'gemini_studio_transfer_queue_v1',
    ]);
    expect(app).toContain("'Export failed: ' + result.error");
    expect(app).toContain("'Save failed: ' + outcome.error");
    expect(app).toContain("'Clipboard is unavailable in this browser'");
    expect(app).toContain("'Copy failed: ' + reason");
    expect(app).toContain('.catch(function(err)');

    // Storage keys: the documented set plus exactly one new Phase 4 key.
    for (const key of [
      "'np_notebook_state'",
      "'np_notebook_state_recovery'",
      "'np_theme'",
      "'np_layout_width'",
      "'gemini_studio_transfer_queue_v1'",
      "'gemini_studio_bus_state_v2'",
    ]) {
      expect(app, key).toContain(key);
    }

    // No app test hooks or kill switches.
    expect(app).not.toMatch(/window\.__nb[A-Za-z0-9_]/);
    expect(app).not.toMatch(/\.skip\(/);
    expect(app).not.toMatch(/\.only\(/);
  });

  test('S5-29 N05..N17: docs, protocol pins, record identity and G4 status are consistent', () => {
    const record = read('docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md');
    // QA-P4F-02: the final identity must be pinned in the §6.4 table itself,
    // not merely somewhere in the record. Phase 5 keeps this historical table
    // frozen; live-app identity moved to the Phase 5 static guard.
    const finalTable = section(record, '### 6.4 Final package identity', '### 6.5');
    expect(finalTable.length).toBeGreaterThan(0);
    expect(finalTable).toContain(G4_SHA256);
    expect(finalTable).toContain(G4_BLOB);
    expect(finalTable).toContain(G4_BYTES);
    expect(finalTable).toContain(G4_CRLF);
    expect(finalTable).toContain(G4_LINES);
    expect(record).toContain('## 6. Batch P4-F');
    for (let i = 1; i <= 30; i++) {
      expect(record, 'S5-' + i).toContain('S5-' + String(i).padStart(2, '0'));
    }

    const protocol = read('docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md');
    expect(protocol).toContain('92b635c2aa6499687e573b5f67ba7809d3d10007');
    expect(protocol).toContain('690cfc8e8e032fe78044da5fcdbe961baffde3c4');
    expect(protocol).toContain('567402aac4d087dd1695309fd2a561c8d033de9d');
    expect(protocol).toContain('5c30b6328d46e3fad07f3e67b6a10c8c61c29d66');
    expect(protocol).toContain(PEER_MD_SHA);
    expect(protocol).toContain(PEER_NP_SHA);
    expect(protocol).toContain('gemini_studio_transfer_queue_v1');
    expect(protocol).toContain('v2 is additive');
    expect(protocol).toContain('Addendum A');

    const trust = read('docs/security/Notebook_Studio_Trust_Model.md');
    expect(trust).toContain('## 6. Phase 4');
    for (const marker of [
      'notebook-studio',
      'nbformat 4.4',
      'max(3, longest backtick run + 1)',
      'at most once',
      'same-origin',
      'acknowledgement-gated',
      'No output is persisted',
    ]) {
      expect(trust, marker).toContain(marker);
    }

    // QA-P4F-02: pin the plan by its line-ending-independent git blob and LF
    // SHA-256 so both a CRLF checkout and an LF checkout pass.
    const planText = read('notebook_studio_remediation_plan.md');
    const planLf = Buffer.from(planText.replace(/\r\n/g, '\n'), 'utf8');
    expect(createHash('sha1')
      .update('blob ' + planLf.length + '\0')
      .update(planLf)
      .digest('hex')).toBe(PLAN_BLOB);
    expect(createHash('sha256').update(planLf).digest('hex').toUpperCase())
      .toBe(PLAN_SHA256);

    // QA-P4F-01: check the single explicit status marker, not a record-wide
    // phrase. A coder-side "DECLARED" is rejected until the auditor decision
    // document exists and declares it.
    const status = /Gate G4 status:\s*(NOT DECLARED|DECLARED)/.exec(record);
    expect(status).toBeTruthy();
    const decisionPath = path.resolve(docs, 'audit', 'Notebook_Studio_Phase4F_Auditor_Decision.md');
    let declared = false;
    if (existsSync(decisionPath)) {
      const decisionText = readFileSync(decisionPath, 'utf8');
      // Require an explicit affirmative decision and never read "NOT DECLARED"
      // as affirmative (QA-P4F-06).
      const affirmative = /\bGate\s+G4\s*:\s*DECLARED\b/i.test(decisionText);
      const negative = /\bGate\s+G4\s*:\s*NOT\s+DECLARED\b/i.test(decisionText);
      declared = affirmative && !negative;
    }
    if (declared) {
      expect(status[1]).toBe('DECLARED');
    } else {
      expect(status[1]).toBe('NOT DECLARED');
      // Only a line-start status claim counts; prose that discusses the phrase
      // (for example this remediation note) is not a declaration.
      expect(record).not.toMatch(/^\s*Gate G4:\s*DECLARED\s*$/mi);
    }
  });

  test('S5-30 N05..N17: every Phase 4 spec is free of skips and fixed sleeps', () => {
    // Build the forbidden literals dynamically so this guard can scan itself.
    const SKIP = '.skip' + '(';
    const ONLY = '.only' + '(';
    const FIXME = 'test.' + 'fixme';
    const SLEEP = 'waitForTimeout' + '(';
    const files = readdirSync(testsDir).filter((f) => /^phase4-.*\.spec\.js$/.test(f));
    expect(files.length).toBeGreaterThanOrEqual(6);
    for (const file of files) {
      const src = readFileSync(path.resolve(testsDir, file), 'utf8');
      expect(src, file).not.toContain(SKIP);
      expect(src, file).not.toContain(ONLY);
      expect(src, file).not.toContain(FIXME);
      expect(src, file).not.toContain(SLEEP);
    }
    // Every row S5-01..S5-30 is exercised by at least one Phase 4 spec.
    const all = files.map((f) => readFileSync(path.resolve(testsDir, f), 'utf8')).join('\n');
    for (let i = 1; i <= 30; i++) {
      expect(all, 'S5-' + i).toContain('S5-' + String(i).padStart(2, '0'));
    }
  });
});
