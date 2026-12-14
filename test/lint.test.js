// The lint runs with the tests, so it runs on every commit and on GitHub. What it looks for: eslint.config.mjs.
// It found, the day it was added (13 December 2026): Reset client in the older app called keyNumbers, which the
// file never imported, so the button stopped with an error before it took its snapshot.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESLint } from 'eslint';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test('no sure mistake in the code of the three programs', async () => {
  const eslint = new ESLint({ cwd: ROOT, warnIgnored: false });
  const results = await eslint.lintFiles(['app/js', 'js', 'game']);
  const found = results.flatMap(r => r.messages.filter(m => m.severity === 2).map(m => `${relative(ROOT, r.filePath)}:${m.line}  ${m.ruleId}: ${m.message}`));
  assert.ok(results.length > 600, `only ${results.length} files were read: is the list of folders right?`);
  assert.deepEqual(found, [], 'fix these, or say why in the line above with eslint-disable-next-line and a reason');
});
