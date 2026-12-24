// Inline-script syntax validation for the single-file app.
// Usage: node tests/check-inline-syntax.mjs
// Extracts every inline <script> block from scripts/notebook-studio.html and
// compiles it with node --check semantics (new Function parses without running).

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = readFileSync(path.resolve(here, '..', 'scripts', 'notebook-studio.html'), 'utf8');

const re = /<script>([\s\S]*?)<\/script>/g;
let match;
let index = 0;
let failed = false;
while ((match = re.exec(html)) !== null) {
  index++;
  try {
    new Function(match[1]);
    console.log(`inline script ${index}: OK (${match[1].length} chars)`);
  } catch (e) {
    failed = true;
    console.error(`inline script ${index}: SYNTAX ERROR: ${e.message}`);
  }
}
if (index === 0) {
  console.error('no inline scripts found — extraction pattern broken?');
  process.exit(1);
}
process.exit(failed ? 1 : 0);
