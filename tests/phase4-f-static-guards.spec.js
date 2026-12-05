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
const PLAN_SHA256 = '8A2B466EA9A6815511F3C72E391741650D66F9E28BB004AFD46B4E50351DB822';

function read(rel) {
  return readFileSync(path.resolve(repo, rel), 'utf8');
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
    const id = appIdentity();
    const record = read('docs/remediation/Notebook_Studio_Phase4_Implementation_Record.md');
    expect(record).toContain(id.sha);
    expect(record).toContain(id.blob);
    expect(record).toContain(id.bytes);
    expect(record).toContain(id.crlf);
    expect(record).toContain(id.lines);
    expect(record).toContain('## 6. Batch P4-F');
    expect(record).toContain('Gate G4');
    for (let i = 1; i <= 30; i++) {
      expect(record, 'S5-' + i).toContain('S5-' + String(i).padStart(2, '0'));
    }

    const protocol = read('docs/remediation/Notebook_Studio_Phase4_Cross_Studio_Protocol.md');
    expect(protocol).toContain('92b635c2aa6499687e573b5f67ba7809d3d10007');
    expect(protocol).toContain('690cfc8e8e032fe78044da5fcdbe961baffde3c4');
    expect(protocol).toContain('567402aac4d087dd1695309fd2a561c8d033de9d');
    expect(protocol).toContain('5c30b6328d46e3fad07f3e67b6a10c8c61c29d66');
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

    const plan = read('notebook_studio_remediation_plan.md');
    expect(createHash('sha256').update(plan).digest('hex').toUpperCase()).toBe(PLAN_SHA256);

    // G4 is only declared by the independent auditor: before the decision the
    // record must not claim it; once the decision document exists and declares
    // it, the record must agree. This stays valid across the declaration step.
    const decisionPath = path.resolve(docs, 'audit', 'Notebook_Studio_Phase4F_Auditor_Decision.md');
    let declared = false;
    if (existsSync(decisionPath)) {
      declared = /Gate G4:\s*DECLARED/.test(readFileSync(decisionPath, 'utf8'));
    }
    if (declared) {
      expect(record).toMatch(/Gate G4[^\n]*DECLARED/);
    } else {
      expect(record).toMatch(/Gate G4[^\n]*(not declared|NOT DECLARED|pending)/i);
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
