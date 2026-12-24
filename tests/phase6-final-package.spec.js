// @ts-check
// Phase 6 final-package guards (S7-01…S7-08).
//
// These are static/reconstruction assertions over the frozen candidate, the generated
// patch, the checksums and the Phase 6 documents. They do not exercise app behavior; the
// functional and security rows remain the Phase 1–5 suites.
//
// No network, no CDN, no fixed sleep. The reconstruction test runs `git apply` against a
// temporary directory only; it never mutates the repository.

import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (...parts) => path.join(ROOT, ...parts);
const bytes = (rel) => fs.readFileSync(P(rel));
const text = (rel) => bytes(rel).toString('utf8');
const sha256 = (rel) =>
  crypto.createHash('sha256').update(bytes(rel)).digest('hex').toUpperCase();
const blob = (rel) =>
  execFileSync('git', ['hash-object', rel], { cwd: ROOT, encoding: 'utf8' }).trim();

const APP = 'scripts/notebook-studio.html';
const BASELINE = 'tests/fixtures/rollback-baseline.html';
const PLAN = 'notebook_studio_remediation_plan.md';
const PATCH = 'docs/remediation/Notebook_Studio_Final.patch';
const REPORT = 'docs/remediation/Notebook_Studio_Final_Report.md';
const RECORD = 'docs/remediation/Notebook_Studio_Phase6_Implementation_Record.md';
const INDEX = 'docs/remediation/Notebook_Studio_Phase6_Evidence_Index.md';
const HANDOFF = 'docs/remediation/Notebook_Studio_Phase6_Handoff.md';
const CHECKSUMS = 'docs/remediation/Notebook_Studio_Phase6_Checksums.sha256';
const DECISION = 'docs/audit/Notebook_Studio_Phase6_Auditor_Decision.md';

const FINAL = {
  blob: '84342be6cd84f3ad312ac747aeb2d1c70e76a33c',
  sha: '7220600BFFAC3BECA24CBD15A2812CB11B9B54EE73475AF50923794D8369A21C',
  size: 256613,
  crlf: 6373,
  lines: 6374,
};
// Canonical (LF) content hash of the final blob. The audited Windows checkout is pinned to
// CRLF by .gitattributes; comparing the canonical blob/LF hash keeps the reconstruction proof
// valid on any line-ending checkout.
const FINAL_LF_SHA = '85DB8DF95468AA246934C894A25E2E8907B7A2CD7B22DBF79D8DB276730E1440';
const BASE = {
  blob: 'd0dddc013c760e3047907d3c7948cede9be85a5a',
  sha: '259C0A7ED880E90C34E2409696494A83CFD59326E33CEA4CC1914AF9770AD944',
  size: 111401,
};
const PLAN_BLOB = '9941b6ba12fc6423a3ec81a530c97ac72ac964fc';

test.describe('phase6-final-package', () => {
  test('S7-01 frozen candidate identity matches the record', () => {
    expect(blob(APP)).toBe(FINAL.blob);
    expect(sha256(APP)).toBe(FINAL.sha);

    const raw = bytes(APP);
    expect(raw.length).toBe(FINAL.size);
    const decoded = raw.toString('utf8');
    expect((decoded.match(/\r\n/g) || []).length).toBe(FINAL.crlf);
    expect(decoded.split('\n').length).toBe(FINAL.lines);

    const record = text(RECORD);
    expect(record).toContain(FINAL.blob);
    expect(record).toContain(FINAL.sha);
    expect(record).toContain('256,613');
    expect(text(REPORT)).toContain(FINAL.blob);
  });

  test('S7-01 baseline, fixture, plan and the P5-close app diff are frozen', () => {
    expect(blob(BASELINE)).toBe(BASE.blob);
    expect(sha256(BASELINE)).toBe(BASE.sha);
    expect(bytes(BASELINE).length).toBe(BASE.size);
    expect(blob(PLAN)).toBe(PLAN_BLOB);

    const changed = execFileSync(
      'git',
      ['diff', '--name-only', '847d743..HEAD', '--', APP],
      { cwd: ROOT, encoding: 'utf8' }
    ).trim();
    expect(changed).toBe('');
  });

  test('S7-02 Gate G0..G5 evidence is indexed and resolvable', () => {
    const index = text(INDEX);
    for (const gate of ['G0', 'G1', 'G2', 'G3', 'G4', 'G5']) {
      expect(index, gate).toMatch(new RegExp(`\\| ${gate} \\|`));
    }

    const record = text(RECORD);
    expect(record).toMatch(/Full matrix: 776\/776 passed/);
    expect(record).toContain('2/2');
    expect(record).toMatch(/4 failed \/ 4 passed/);
    expect(record).toMatch(/Gate G5/);

    const specs = [...index.matchAll(/`(phase[0-9a-z-]+\.spec\.js)`/g)].map((m) => m[1]);
    expect(specs.length).toBeGreaterThan(20);
    for (const spec of specs) {
      expect(fs.existsSync(P('tests', spec)), spec).toBe(true);
    }
  });

  test('S7-03 diff review and the retained-feature inventory are recorded', () => {
    const report = text(REPORT);
    expect(report).toContain('3,774 / 612');
    expect(report).toContain('3,693 / 531');
    for (const feature of [
      'Markdown rendering',
      'Python / Pyodide execution',
      'JavaScript execution',
      'HTML and CSS previews',
      'JSON / YAML cells',
      'SQL / sql.js',
      'Multiple tabs',
      'Browser persistence',
      'Native file I/O',
      'Variable inspector',
      'Plot rendering',
      'Studio Bus transfers',
      'Command palette',
      'Import/export',
      'Demo/starter notebook',
    ]) {
      expect(report, feature).toContain(feature);
    }
    expect(report).toMatch(/Chromium \+ Firefox/);
    expect(report).toMatch(/No lost features/);
  });

  test('S7-04 every N-series finding and D001 has one valid disposition', () => {
    const report = text(REPORT);
    const ids = [
      ...Array.from({ length: 19 }, (_, i) => `N${String(i + 1).padStart(2, '0')}`),
      'D001',
    ];
    const allowed = ['fixed', 'disproved', 'deferred (approved)', 'failed', 'blocked', 'not run'];
    let fixed = 0;

    for (const id of ids) {
      const row = report.split(/\r?\n/).find((line) => line.startsWith(`| ${id} |`));
      expect(row, id).toBeTruthy();
      const cells = (row ?? '').split('|').map((cell) => cell.trim());
      const disposition = (cells[cells.length - 2] ?? '').toLowerCase();
      expect(
        allowed.some((token) => disposition.startsWith(token)),
        `${id}: ${disposition}`
      ).toBe(true);
      if (disposition.startsWith('fixed')) fixed += 1;
    }

    expect(fixed).toBe(20);
    expect(report).toMatch(/20 fixed, 0 disproved, 0 failed, 0 not run/);
  });

  test('S7-05 deliverable checksums verify and cover the anchors', () => {
    const lines = text(CHECKSUMS).split(/\r?\n/).filter(Boolean);
    expect(lines.length).toBeGreaterThanOrEqual(8);

    const covered = new Set();
    for (const line of lines) {
      const match = line.match(/^([A-F0-9]{64})\s{2}(.+)$/);
      expect(match, line).toBeTruthy();
      const [, hash, rel] = match;
      const normalized = rel.replace(/\\/g, '/');
      expect(fs.existsSync(P(normalized)), normalized).toBe(true);
      expect(sha256(normalized), normalized).toBe(hash);
      covered.add(normalized);
    }

    for (const required of [APP, BASELINE, PLAN, PATCH, REPORT, RECORD, INDEX, HANDOFF]) {
      expect(covered.has(required), required).toBe(true);
    }
  });

  test('S7-06 the patch reconstructs the frozen final byte-for-byte', () => {
    expect(text(PATCH)).toContain('index d0dddc0..84342be');

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nb-p6-reconstruct-'));
    try {
      fs.mkdirSync(path.join(tmp, 'scripts'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'scripts', 'notebook-studio.html'), bytes(BASELINE));
      execFileSync('git', ['apply', '--whitespace=nowarn', P(PATCH)], {
        cwd: tmp,
        stdio: 'pipe',
      });
      const rebuilt = fs.readFileSync(
        path.join(tmp, 'scripts', 'notebook-studio.html'),
        'utf8'
      );
      const canonical = rebuilt.replace(/\r\n/g, '\n');
      expect(
        crypto.createHash('sha256').update(canonical, 'utf8').digest('hex').toUpperCase()
      ).toBe(FINAL_LF_SHA);
      const rebuiltBlob = execFileSync('git', ['hash-object', 'scripts/notebook-studio.html'], {
        cwd: tmp,
        encoding: 'utf8',
      }).trim();
      expect(rebuiltBlob).toBe(FINAL.blob);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('S7-07 rollback is documented and the fixture is byte-exact', () => {
    const report = text(REPORT);
    expect(report).toMatch(/## 8\. Safe rollback/);
    expect(report).toContain('Do not clear `localStorage`');
    expect(report).toContain('np_notebook_state');
    expect(fs.existsSync(P('tests/phase1-rollback.spec.js'))).toBe(true);
    expect(blob(BASELINE)).toBe(BASE.blob);
  });

  test('S7-08 Gate G6 is auditor-only and the declared status is consistent', () => {
    const record = text(RECORD);
    expect(record).toMatch(/only the independent auditor/i);

    if (!fs.existsSync(P(DECISION))) {
      expect(record).toContain('Gate G6 status: NOT DECLARED');
    } else {
      const decision = text(DECISION);
      const affirmative = /\bGate\s+G6\s*(?::|\bis)\s*DECLARED\b/i.test(decision);
      expect(decision).toMatch(/auditor/i);
      expect(decision).toMatch(/decision/i);
      if (affirmative) {
        expect(record).toContain('Gate G6 status: DECLARED');
      } else {
        expect(record).toContain('Gate G6 status: NOT DECLARED');
      }
    }

    for (const file of [REPORT, RECORD, INDEX, HANDOFF]) {
      expect(text(file), file).not.toMatch(/\bPENDING\b/);
    }
  });
});
