// QUESTIONS.md stays the short list: every question is filed under its month, and the index names each one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('QUESTIONS.md and docs/questions are current (run node tools/questions.mjs)', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/questions.mjs', import.meta.url)), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
