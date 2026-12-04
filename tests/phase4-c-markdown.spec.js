// Phase 4 P4-C Markdown matrix (docs/remediation/Notebook_Studio_Phase4_Handoff.md §7).
// Rows S5-13..S5-16 run on both file:// and loopback HTTP (Chromium + Firefox,
// fresh contexts, synthetic storage). NB_APP_PATH runs the whole spec against
// the byte-exact P4-B app for the negative control.
//
// No app test hooks; no .skip/.only; no fixed sleeps. The test-side extractor
// reads the exported document only (it is not an app API).

import { test, expect } from '@playwright/test';
import * as h from './helpers.js';

const ORIGINS = ['file', 'http'];

// --- Synthetic fixtures ------------------------------------------------------

function cell(id, language, content) {
  return {
    id: id,
    type: language === 'markdown' ? 'markdown' : 'code',
    language: language,
    content: content,
    executionCount: null,
  };
}

function workspace(cells, id = 'nbP4C', name = 'phase4c.nb') {
  return { activeId: id, notebooks: [{ id: id, name: name, cells: cells }] };
}

// --- Page helpers ------------------------------------------------------------

async function openWorkspace(page, appUrl, ws) {
  await h.seedStorage(page, { np_notebook_state: JSON.stringify(ws) });
  await page.goto(appUrl, { timeout: 60000 });
  await h.waitForApp(page);
}

async function exportMarkdown(page) {
  return h.captureDownload(page, async () => {
    await page.click('#btnExportMenu');
    await page.click('#exportMarkdown');
  });
}

const BACKTICK = String.fromCharCode(96);

/**
 * Minimal fenced-block reader for the exported document (test-only).
 *
 * LIMITATION (QA-P4C-03, test-side only): any line of 3+ backticks followed
 * by an allowed info string is treated as an opening fence. A Markdown *cell*
 * that itself embeds a fenced code block would therefore be misread, so the
 * fixtures deliberately avoid fenced Markdown content. This reader is not part
 * of the app and never influences production behavior.
 */
function extractFencedBlocks(md) {
  const lines = String(md).split('\n');
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const match = /^(`{3,})([A-Za-z0-9_+.-]*)$/.exec(lines[i]);
    if (!match) continue;
    const fence = match[1];
    const content = [];
    i++;
    while (i < lines.length && lines[i] !== fence) {
      content.push(lines[i]);
      i++;
    }
    blocks.push({
      fenceLength: fence.length,
      language: match[2],
      content: content.join('\n'),
    });
  }
  return blocks;
}

for (const origin of ORIGINS) {
  test.describe(`phase4c-markdown @${origin}`, () => {
    let appUrl;

    test.setTimeout(120000);

    test.beforeAll(async () => {
      await h.startHttpServer();
      appUrl = h.getAppUrl(origin);
    });

    // ---------------------------------------------------------------
    // S5-13: the fence is longer than every backtick run in the cell.
    // ---------------------------------------------------------------
    test('S5-13 N13: fences adapt to embedded backtick runs', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const three = 'before\n' + BACKTICK.repeat(3) + '\nafter';
      const five = 'a ' + BACKTICK.repeat(5) + ' b';
      await openWorkspace(page, appUrl, workspace([
        cell('c3', 'javascript', three),
        cell('c5', 'python', five),
      ]));
      const md = (await exportMarkdown(page)).bytes;
      const blocks = extractFencedBlocks(md);
      expect(blocks).toHaveLength(2);
      expect(blocks[0].fenceLength).toBe(4);
      expect(blocks[0].language).toBe('javascript');
      expect(blocks[0].content).toBe(three);
      expect(blocks[1].fenceLength).toBe(6);
      expect(blocks[1].language).toBe('python');
      expect(blocks[1].content).toBe(five);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-14: Markdown cell source is emitted verbatim, no fence added.
    // ---------------------------------------------------------------
    test('S5-14 N13: Markdown source is verbatim', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      // QA-P4C-02: Unicode, trailing spaces and trailing newlines are part of
      // the byte-exact fixture (not just ASCII prose).
      const source = '# Title\n\nText with ' + BACKTICK + 'inline' + BACKTICK +
        ' and <div> and trailing spaces  \nUnicode \u{1F600} caf\u00e9\n\n';
      await openWorkspace(page, appUrl, workspace([
        cell('m1', 'markdown', source),
      ]));
      const md = (await exportMarkdown(page)).bytes;
      // Exactly header + verbatim source + the structural blank line.
      expect(md).toBe('# phase4c.nb\n\n' + source + '\n\n');
      expect(extractFencedBlocks(md)).toHaveLength(0);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-15: the info string is the normalized canonical language.
    // ---------------------------------------------------------------
    test('S5-15 N13: fence info strings are normalized', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      await openWorkspace(page, appUrl, workspace([
        cell('p', 'python', 'print(1)'),
        cell('j', 'javascript', 'return 1;'),
        cell('s', 'sql', 'SELECT 1;'),
        cell('y', 'yaml', 'a: 1'),
        cell('q', 'json', '{"a": 1}'),
      ]));
      const blocks = extractFencedBlocks((await exportMarkdown(page)).bytes);
      expect(blocks.map((b) => b.language)).toEqual(
        ['python', 'javascript', 'sql', 'yaml', 'json']);
      blocks.forEach((b) => {
        expect(b.language).toMatch(/^[a-z0-9_+.-]*$/);
        expect(b.fenceLength).toBe(3);
      });

      // QA-P4C-01: load/import normalize unknown languages to python, so a
      // canonical-only fixture cannot prove normalizeFenceLanguage is
      // load-bearing (removing it survived 16/16). Drive the real language
      // control to a non-canonical value instead: a synthetic option with a
      // space and capitals must be lowercased and stripped to 'weirdlang'
      // (an info string may not contain spaces). This exercises the same
      // model path the export uses; no app hook is involved.
      await page.evaluate(() => {
        const sel = document.querySelector('.notebook-cell .cell-lang-select');
        sel.add(new Option('weird', 'Weird Lang'));
        sel.value = 'Weird Lang';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      const weird = extractFencedBlocks((await exportMarkdown(page)).bytes);
      expect(weird.map((b) => b.language)).toEqual(
        ['weirdlang', 'javascript', 'sql', 'yaml', 'json']);
      weird.forEach((b) => expect(b.language).not.toMatch(/[\s`]/));

      // An empty language has no select option, so the DOM resolves the value
      // to ''; the app accepts that as a code cell and the info string must
      // fall back to 'text' (removing the normalizer would emit an empty
      // info string here).
      await page.evaluate(() => {
        const sel = document.querySelector('.notebook-cell .cell-lang-select');
        sel.value = '';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      const emptyLang = extractFencedBlocks((await exportMarkdown(page)).bytes);
      expect(emptyLang.map((b) => b.language)).toEqual(
        ['text', 'javascript', 'sql', 'yaml', 'json']);

      // AUD-P4C-01: pin the punctuation deletion, not only case/whitespace.
      // 'C++ (legacy)' must keep the allowed '+' and drop the space and
      // parentheses. A whitespace-only stripper would leave 'c++(legacy)'; a
      // stripper that also deleted '+' would leave 'clegacy'.
      await page.evaluate(() => {
        const sel = document.querySelector('.notebook-cell .cell-lang-select');
        sel.add(new Option('c++', 'C++ (legacy)'));
        sel.value = 'C++ (legacy)';
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      const punct = extractFencedBlocks((await exportMarkdown(page)).bytes);
      expect(punct.map((b) => b.language)).toEqual(
        ['c++legacy', 'javascript', 'sql', 'yaml', 'json']);
      mon.expectNone();
    });

    // ---------------------------------------------------------------
    // S5-16: full exact-text fixture (backtick runs, trailing newline,
    // empty cell, blank lines, Unicode, SQL) plus a Markdown cell.
    // ---------------------------------------------------------------
    test('S5-16 N13: code text round-trips exactly', async ({ page }) => {
      const mon = h.trackErrors(page, origin);
      const js = 'const s = "' + BACKTICK.repeat(5) + '";\n' +
        BACKTICK.repeat(5) + '\nreturn s;';
      const trailing = 'print("line")\n';
      const blanks = 'a\n\nb\nc';
      const unicode = 'const e = "\u{1F600}";';
      const sql = 'SELECT *\nFROM t;';
      const markdown = '# Doc\n\nPlain prose.';
      await openWorkspace(page, appUrl, workspace([
        cell('js', 'javascript', js),
        cell('py', 'python', trailing),
        cell('empty', 'python', ''),
        cell('blanks', 'javascript', blanks),
        cell('uni', 'javascript', unicode),
        cell('sql', 'sql', sql),
        cell('md', 'markdown', markdown),
      ]));
      const md = (await exportMarkdown(page)).bytes;
      const blocks = extractFencedBlocks(md);
      expect(blocks).toHaveLength(6);
      expect(blocks.map((b) => b.content)).toEqual([js, trailing, '', blanks, unicode, sql]);
      expect(blocks.map((b) => b.language)).toEqual(
        ['javascript', 'python', 'python', 'javascript', 'javascript', 'sql']);
      expect(blocks[0].fenceLength).toBe(6);
      expect(blocks[3].content).toBe('a\n\nb\nc');
      expect(md).toContain(markdown);
      mon.expectNone();
    });
  });
}
