// The publishing chain: what GitHub runs for this repository, and with which rights.
// A workflow that drifts from these lines fails the run, so a loosened right or an unpinned action is seen at once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../.github/workflows/', import.meta.url));
const flows = Object.fromEntries(readdirSync(DIR).filter(f => /\.ya?ml$/.test(f)).map(f => [f, readFileSync(DIR + f, 'utf8')]));

// golden.yml runs the golden households on every push; keepalive.yml reads one public row every 3 days (curl only).
test('the workflows are the five known ones', () => {
  assert.deepEqual(Object.keys(flows).sort(), ['backup.yml', 'golden.yml', 'keepalive.yml', 'publish.yml', 'test.yml'], 'a new workflow: add its rights to this test');
});

test('every outside action is pinned to one exact commit, with its version beside it', () => {
  for (const [f, text] of Object.entries(flows)) {
    const uses = [...text.matchAll(/uses:\s*(\S+)(.*)/g)];
    assert.ok(uses.length || f === 'keepalive.yml', `${f} uses no action?`);
    for (const [, what, rest] of uses) {
      assert.match(what, /^actions\/[a-z-]+@[0-9a-f]{40}$/, `${f}: ${what} is not an action of GitHub itself pinned to a commit`);
      assert.match(rest, /#\s*v\d+\.\d+\.\d+/, `${f}: ${what} needs its version in a comment`);
    }
  }
});

test('each workflow says what it may do, and only the publish may write', () => {
  for (const [f, text] of Object.entries(flows)) {
    const rights = text.match(/^permissions:\n((?:  .*\n)+)/m);
    assert.ok(rights, `${f} has no permissions block (GitHub then gives the default rights)`);
    assert.equal(rights[1].trim(), f === 'publish.yml' ? 'contents: write' : 'contents: read', f);
    assert.doesNotMatch(text, /pull_request_target|write-all/, f);
    assert.match(text, /timeout-minutes: \d+/, `${f} has no time limit`);
  }
});

test('secrets are read by the backup alone, and a run started by anyone\'s pull request has none', () => {
  for (const [f, text] of Object.entries(flows)) assert.equal(/secrets\./.test(text), f === 'backup.yml', f);
  assert.doesNotMatch(flows['backup.yml'], /pull_request|^\s*push:/m);
  assert.match(flows['publish.yml'], /^on:\n  workflow_dispatch:/m, 'the publish starts by hand only');
  for (const f of ['test.yml', 'backup.yml']) assert.match(flows[f], /persist-credentials: false/, f);
});

test('the test tools are installed exactly as the lock file lists them, and no install script runs', () => {
  for (const f of ['test.yml', 'publish.yml']) {
    assert.match(flows[f], /run: npm ci --ignore-scripts/, f);
    assert.doesNotMatch(flows[f], /npm install/, f);
  }
});
