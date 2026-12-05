// Phase 5 P5-E static guards, docs/identity/G5 map and final package
// (docs/remediation/Notebook_Studio_Phase5_Handoff.md §9). Origin-independent
// source/document guards; they run once per browser project and do not open the
// app. Runtime behavior is covered by the P5-A..P5-D specs.

import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const appPath = process.env.NB_APP_PATH
  ? path.resolve(process.env.NB_APP_PATH)
  : path.resolve(repo, 'scripts', 'notebook-studio.html');
const testsDir = path.resolve(repo, 'tests');
const docsDir = path.resolve(repo, 'docs');

// Frozen plan identity (line-ending independent git blob + LF SHA-256).
const PLAN_BLOB = '9941b6ba12fc6423a3ec81a530c97ac72ac964fc';
const PLAN_SHA256 = '0ADF89542ACF3B9CDE0EEBD7C94542668CFA3CE1C8CD748B4F84DEF442A17B74';

// Frozen final app identity (P5-E package).
const EXPECTED_APP = {
  blob: '84342be6cd84f3ad312ac747aeb2d1c70e76a33c',
  sha: '7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C',
  bytes: '256,613',
  crlf: '6,373',
  lines: '6,374',
};

// Byte-exact control identities recorded in the Phase 5 record.
const CONTROLS = {
  g4: {
    blob: 'f14f598afc68fb8b9085663f5de7979bb2c2b7bc',
    sha: '7733AD4A5BDEE82A600A39A048D930766E5CE566528141BA59980CAFE88FE145',
    bytes: '241,891',
  },
  p5a: {
    blob: '5ad13720832330c68b487f99c0192e77b4364bdf',
    sha: 'AE964E5CDA5C521FBE9FEC687B5E9AB17BCC9E51482676F8A289BDAB1109B246',
    bytes: '254,087',
  },
  p5c: {
    blob: '84342be6cd84f3ad312ac747aeb2d1c70e76a33c',
    sha: '7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C',
    bytes: '256,613',
  },
};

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

test.describe('phase5-e-static-guards', () => {
  test('S6-21: Phase 5 source invariants are present', () => {
    const app = readFileSync(appPath, 'utf8');

    // Accessibility/focus contract: ARIA roles, names, live regions, inert.
    for (const marker of [
      'role="tablist"',
      "tab.setAttribute('role', 'tab')",
      'aria-selected',
      'aria-activedescendant',
      'aria-modal="true"',
      'aria-live="polite"',
      'aria-hidden="true"',
      "setAttribute('inert', '')",
      "removeAttribute('inert')",
      'function openCommandPalette()',
      'function closeCommandPalette()',
      'paletteOpener',
      'ArrowRight',
      'ArrowLeft',
    ]) {
      expect(app, marker).toContain(marker);
    }

    // Narrow-layout media queries.
    expect(app).toContain('@media (max-width: 900px)');
    expect(app).toContain('@media (max-width: 600px)');

    // Essential-dependency boot guard and its panel.
    expect(app).toContain("if (typeof window.CodeMirror === 'undefined')");
    expect(app).toContain('id="dependencyFailure"');
    expect(app).toContain('Editor dependency unavailable');

    // CI workflow markers.
    const workflow = read('.github/workflows/playwright.yml');
    expect(workflow).toContain('node tests/check-inline-syntax.mjs');
    expect(workflow).toMatch(/run:\s*npx playwright test\s*$/m);
    expect(workflow).not.toMatch(/run:\s*npx playwright test\s+tests\//);
    expect(workflow).toContain('chromium firefox');
    expect(workflow).toContain('upload-artifact@v4');

    // Storage keys and schemaVersion.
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
    expect(app).toContain('const SCHEMA_VERSION = 1;');
    expect(app).toContain('const MAX_SUPPORTED_SCHEMA_VERSION = 1;');

    // Phase 1-4 invariants (selected): formats, Bus v2, run gate, disposal,
    // queue, SQL cap and timeouts.
    for (const marker of [
      "const NB_FORMAT = 'notebook-studio';",
      'const NB_FORMAT_VERSION = 1;',
      'const JUPYTER_NBFORMAT = 4;',
      'const JUPYTER_NBFORMAT_MINOR = 4;',
      'const BUS_SCHEMA_VERSION = 2;',
      'const BUS_MAX_CONTENT_CHARS = 100000;',
      'const SQL_ROW_LIMIT = 500;',
      'const JS_RUN_TIMEOUT_MS = 10000;',
      'const PYODIDE_LOAD_TIMEOUT_MS = 30000;',
      'function commitRun(',
      'if (cellData.__runGen !== myGen)',
      'function disposeCellInstance',
      'const snapshot = nb.cells.slice()',
      'function runPyodideExclusive',
    ]) {
      expect(app, marker).toContain(marker);
    }

    // No output persistence in the exported document shape.
    const docIdx = app.indexOf('function buildNotebookDocument(nb)');
    expect(docIdx).toBeGreaterThan(-1);
    expect(app.slice(docIdx, docIdx + 1000)).not.toContain('outputModel:');

    // No app test hooks, skips or rendering features that are explicitly out.
    expect(app).not.toMatch(/window\.__nb[A-Za-z0-9_]/);
    expect(app).not.toMatch(/\.skip\(/);
    expect(app).not.toMatch(/\.only\(/);
    expect(app).not.toMatch(/mermaid|mathjax|katex/i);
  });

  test('S6-22: docs, live identity, plan and the G5 map are consistent', () => {
    const live = appIdentity();
    // QA-P5E-02: the final shipped identity is frozen in code, not only in the
    // record, so a coordinated app+record edit cannot silently pass.
    expect(live).toEqual(EXPECTED_APP);
    const record = read('docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md');
    const trust = read('docs/security/Notebook_Studio_Trust_Model.md');

    // Live identity pinned inside the final identity table.
    const finalTable = section(record, '### 5.4 Final package identity', '### 5.5');
    expect(finalTable.length).toBeGreaterThan(0);
    for (const value of [live.blob, live.sha, live.bytes, live.crlf, live.lines]) {
      expect(finalTable, value).toContain(value);
    }

    // Phase 5 batches and every row S6-01..S6-24 are recorded.
    for (const marker of [
      '## 1. Batch P5-A', '## 2. Batch P5-B', '## 3. Batch P5-C',
      '## 4. Batch P5-D', '## 5. Batch P5-E',
    ]) {
      expect(record, marker).toContain(marker);
    }
    for (let i = 1; i <= 24; i++) {
      expect(record, 'S6-' + String(i).padStart(2, '0'))
        .toContain('S6-' + String(i).padStart(2, '0'));
    }

    // Gate G5 map: only the auditor decision may flip the status.
    const status = /Gate G5 status:\s*(NOT DECLARED|DECLARED)/.exec(record);
    expect(status).toBeTruthy();
    const decisionPath = path.resolve(docsDir, 'audit', 'Notebook_Studio_Phase5E_Auditor_Decision.md');
    let declared = false;
    if (existsSync(decisionPath)) {
      const decisionText = readFileSync(decisionPath, 'utf8');
      // QA-P5E-01: provenance marker (an auditor decision document) and both
      // accepted declaration phrasings ("Gate G5: DECLARED" / "Gate G5 is DECLARED").
      expect(decisionText).toMatch(/auditor/i);
      expect(decisionText).toMatch(/decision/i);
      const affirmative = /\bGate\s+G5\s*(?::|\bis)\s*DECLARED\b/i.test(decisionText);
      // A decision may mention a historical "NOT DECLARED" alongside the final
      // declaration; only an affirmative declaration is treated as authoritative.
      declared = affirmative;
    }
    if (declared) {
      expect(status[1]).toBe('DECLARED');
    } else {
      expect(status[1]).toBe('NOT DECLARED');
      expect(record).not.toMatch(/^\s*Gate G5:\s*DECLARED\s*$/mi);
    }

    // The plan is unchanged (line-ending independent).
    const planText = read('notebook_studio_remediation_plan.md');
    const planLf = Buffer.from(planText.replace(/\r\n/g, '\n'), 'utf8');
    expect(createHash('sha1')
      .update('blob ' + planLf.length + '\0')
      .update(planLf)
      .digest('hex')).toBe(PLAN_BLOB);
    expect(createHash('sha256').update(planLf).digest('hex').toUpperCase())
      .toBe(PLAN_SHA256);

    // Trust model Phase 5 boundaries and the dependency/decision claims.
    for (const marker of [
      '## 7. Phase 5',
      '### 8.1 Control inventory',
      '### 8.2 Permission and denial inventory',
      '### 8.3 Mermaid/MathJax decision',
      'evaluated but not adopted',
      'no offline-execution claim',
      '**not implemented**',
      'CodeMirror 5.65.16',
      'js-yaml 4.1.0',
      'marked 12.0.2',
      'DOMPurify 3.5.1',
      'Pyodide 0.25.1',
      'sql.js 1.10.3',
      'No full WCAG',
      'WebKit',
      'SRI',
      'CSP',
    ]) {
      expect(trust, marker).toContain(marker);
    }
  });

  test('S6-23: every Phase 5 spec is free of skips and fixed sleeps', () => {
    const SKIP = '.skip' + '(';
    const ONLY = '.only' + '(';
    const FIXME = 'test.' + 'fixme';
    const SLEEP = 'waitForTimeout' + '(';
    const files = readdirSync(testsDir).filter((f) => /^phase5-.*\.spec\.js$/.test(f));
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      const src = readFileSync(path.resolve(testsDir, file), 'utf8');
      expect(src, file).not.toContain(SKIP);
      expect(src, file).not.toContain(ONLY);
      expect(src, file).not.toContain(FIXME);
      expect(src, file).not.toContain(SLEEP);
    }
    // Every S6 row is exercised by at least one Phase 5 spec.
    const all = files.map((f) => readFileSync(path.resolve(testsDir, f), 'utf8')).join('\n');
    for (let i = 1; i <= 24; i++) {
      expect(all, 'S6-' + String(i).padStart(2, '0'))
        .toContain('S6-' + String(i).padStart(2, '0'));
    }
  });

  test('S6-24: the final package evidence and controls are recorded', () => {
    const record = read('docs/remediation/Notebook_Studio_Phase5_Implementation_Record.md');
    const evidence = section(record, '### 5.5 Final package evidence', '### 5.6');
    expect(evidence.length).toBeGreaterThan(0);
    const lower = evidence.toLowerCase();
    for (const marker of [
      'full matrix', 'stability', 'rollback', '--list', 'inline syntax',
      'git diff --check', 'byte-exact', 'identity',
    ]) {
      expect(lower, marker).toContain(marker);
    }
    expect(evidence).not.toMatch(/pending/i);
    // QA-P5E-04: the recorded final values are pinned, not only the labels; the
    // rollback marker is unique so removing one value cannot be masked.
    for (const value of ['758/758 passed', '40/40 passed', 'Rollback: **2/2 passed**', '208,160']) {
      expect(evidence, value).toContain(value);
    }
    // Byte-exact control identities are recorded.
    for (const value of [
      CONTROLS.g4.blob, CONTROLS.g4.sha, CONTROLS.g4.bytes,
      CONTROLS.p5a.blob, CONTROLS.p5a.sha, CONTROLS.p5a.bytes,
      CONTROLS.p5c.blob, CONTROLS.p5c.sha, CONTROLS.p5c.bytes,
    ]) {
      expect(evidence, value).toContain(value);
    }
  });
});
