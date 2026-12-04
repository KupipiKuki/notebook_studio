// Phase 3 P3-F static guards (docs/remediation/Notebook_Studio_Phase3_Handoff.md §17).
// Origin-independent source/document guards. They run once per browser project and
// do not open the app; the runtime rows for P3-A..E already cover behavior.

import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const appPath = path.resolve(repo, 'scripts', 'notebook-studio.html');
const docs = path.resolve(repo, 'docs');

function readApp() {
  return readFileSync(appPath, 'utf8');
}

test.describe('phase3-f-static-guards', () => {
  test('S4-31 N06: Phase 3 source invariants are present', () => {
    const app = readApp();

    // P3-D: single disposal path before the map/container are dropped.
    expect(app).toContain('function disposeCellInstance');
    expect(app).toContain('function disposeOutput');
    const renderIdx = app.indexOf('function renderCells()');
    const renderWindow = app.slice(renderIdx, renderIdx + 20000);
    const disposeIdx = renderWindow.indexOf('disposeCellInstance(inst)');
    const clearIdx = renderWindow.indexOf('cellInstances.clear()');
    expect(renderIdx).toBeGreaterThan(-1);
    expect(disposeIdx).toBeGreaterThan(-1);
    expect(clearIdx).toBeGreaterThan(-1);
    expect(disposeIdx).toBeLessThan(clearIdx);
    expect(app).toContain('disposeOutput(outputBox)');
    expect(app).toContain('disposeOutput(inst.outputEl)');

    // P3-A/P3-C: commit gate, ownership checks and the run-all outcome policy.
    const commitIdx = app.indexOf('function commitRun(');
    const commitWindow = app.slice(commitIdx, commitIdx + 12000);
    expect(commitIdx).toBeGreaterThan(-1);
    expect(commitWindow).toContain('if (cellData.__runGen !== myGen)');
    expect(commitWindow).toContain('currentSource !== sourceAtStart');
    expect(commitWindow).toContain('error.__rendered !== true');
    expect(app).toContain('return commitRun(');
    expect(app).toContain('function createOutputContext(outputEl, inst, isLive)');
    expect(app).toContain('createOutputContext(inst.outputEl, inst, isLive)');
    expect(app).toContain('const snapshot = nb.cells.slice()');
    expect(app).toContain('Run all stopped: notebook changed');
    expect(app).toContain('Run all cancelled after ');
    expect(app).toContain(' cells failed');
    expect(app).toContain(" cells executed!'");
    expect(app).toContain(" skipped)'");
    expect(app).toContain('more rows not shown (limit ');

    // P3-B/P3-E: one Pyodide queue, bounded waits, SQL cap/reset and Markdown gate.
    expect(app).toContain('function runPyodideExclusive');
    expect(app).toContain('const JS_RUN_TIMEOUT_MS = 10000');
    expect(app).toContain('const PYODIDE_LOAD_TIMEOUT_MS = 30000');
    expect(app).toContain('const SQL_ROW_LIMIT = 500');
    expect(app).toContain('Reset SQL Database');
    expect(app).toContain('hasMarkdownSource');

    // P2-B/P3-D: one runner frame and one Studio Bus channel.
    expect((app.match(/data-nb-js-runner/g) || []).length).toBe(1);
    expect((app.match(/new BroadcastChannel\(/g) || []).length).toBe(1);

    // No app test hooks or kill switches.
    expect(app).not.toMatch(/window\.__nb[A-Za-z0-9_]/);
    expect(app).not.toMatch(/\.skip\(/);
    expect(app).not.toMatch(/\.only\(/);
  });

  test('S4-32 N06: Phase 3 specs contain no skips or fixed sleeps', () => {
    const testsDir = path.resolve(repo, 'tests');
    // Build the forbidden literals dynamically so this guard can scan itself.
    const SKIP = '.skip' + '(';
    const ONLY = '.only' + '(';
    const FIXME = 'test.' + 'fixme';
    const SLEEP = 'waitForTimeout' + '(';
    const files = readdirSync(testsDir).filter((f) => /^phase3-.*\.spec\.js$/.test(f));
    expect(files.length).toBeGreaterThanOrEqual(6);
    for (const f of files) {
      const src = readFileSync(path.resolve(testsDir, f), 'utf8');
      expect(src, f).not.toContain(SKIP);
      expect(src, f).not.toContain(ONLY);
      expect(src, f).not.toContain(FIXME);
      expect(src, f).not.toContain(SLEEP);
    }
  });

  test('S4-33 N06: record identity and Phase 3 documentation are consistent', () => {
    const appBytes = readFileSync(appPath);
    const sha = createHash('sha256').update(appBytes).digest('hex').toUpperCase();
    const text = appBytes.toString('utf8');
    const lf = Buffer.from(text.replace(/\r\n/g, '\n'), 'utf8');
    const blob = createHash('sha1')
      .update('blob ' + lf.length + '\0')
      .update(lf)
      .digest('hex');
    const bytesWithCommas = String(appBytes.length).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const crlfWithCommas = String((text.match(/\r\n/g) || []).length)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    const linesWithCommas = String(text.split(/\r\n|\n/).length)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    const record = readFileSync(
      path.resolve(docs, 'remediation', 'Notebook_Studio_Phase3_Implementation_Record.md'), 'utf8');
    expect(record).toContain(sha);
    expect(record).toContain(blob);
    expect(record).toContain(bytesWithCommas);
    expect(record).toContain(crlfWithCommas);
    expect(record).toContain(linesWithCommas);
    expect(record).toContain('Gate G3');
    expect(record).toContain('7399ffe');

    const trust = readFileSync(
      path.resolve(docs, 'security', 'Notebook_Studio_Trust_Model.md'), 'utf8');
    const trustLower = trust.toLowerCase();
    expect(trust).toContain('Phase 3');
    for (const marker of ['run ownership', 'queue', 'run-all', 'teardown', 'sql', 'timeout']) {
      expect(trustLower, marker).toContain(marker);
    }
    expect(trustLower).toContain('run ownership');
    expect(trust.replace(/\s+/g, ' ')).toContain('Gate G3 was declared by the independent auditor');

    const decision = readFileSync(
      path.resolve(docs, 'audit', 'Notebook_Studio_Phase3F_Auditor_Decision.md'), 'utf8');
    expect(decision).toContain('Gate G3: DECLARED');
    expect(decision).toContain(sha);
    expect(decision).toContain(blob);

    const handoff = readFileSync(
      path.resolve(docs, 'remediation', 'Notebook_Studio_Phase3_Handoff.md'), 'utf8');
    expect(handoff).toContain('## 13.');
    expect(handoff).toContain('## 17.');
  });
});
