// The dictionary of the plan (js/types.js and PLAN.md) stays true to the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { shape, users, written, built } from '../../tools/app_plan.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const plan = shape('Plan');
const names = plan.map(k => k.name);

test('every key the app writes on the plan is in the dictionary', () => {
  const missing = written().filter(k => !names.includes(k));
  assert.deepEqual(missing, [], `add to app/js/types.js: ${missing.join(', ')}`);
});

test('every key in the dictionary is used by the app, and says what it holds', () => {
  // v is the version of the plan's shape: kept for a later change of shape, read by nothing yet.
  const unused = names.filter(k => k !== 'v' && !users(k).reads.length && !users(k).writes.length);
  assert.deepEqual(unused, [], `in app/js/types.js but used nowhere: ${unused.join(', ')}`);
  for (const k of plan) assert.ok(k.text.length > 10, `${k.name} needs a line that says what it holds`);
});

test('PLAN.md is current', () => {
  assert.equal(readFileSync(`${root}app/PLAN.md`, 'utf8'), built(), 'run: node tools/app_plan.mjs');
});

test('the math, the store and the flow pass the type check', { timeout: 120000 }, () => {
  const r = spawnSync(process.execPath, [`${root}tools/app_check.mjs`], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('the type imports carry no version stamp, so the editor can follow them to types.js', () => {
  const stamped = readFileSync(`${root}app/js/math/core/picture.js`, 'utf8').match(/\{import\('[^']+\?v=/);
  assert.equal(stamped, null, 'tools/app_stamp.cjs must leave {import(...)} in comments alone');
});
