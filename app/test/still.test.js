// SPDX-License-Identifier: AGPL-3.0-only
// The page holds still under the finger (js/still.js): the same page keeps its place after a tap, and a tap counts
// even when the list was drawn again before the finger was up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { keepSpot, sameButton } from '../js/still.js';

const btn = (textContent, className = 'chip') => ({ textContent, className });

test('the tapped button is found again: the same words, at the same place among as many', () => {
  const then = [btn('Remove', 'btn'), btn('Done', 'btn'), btn('Remove', 'btn')],
    now = [btn('Remove', 'btn'), btn('Exact'), btn('Done', 'btn'), btn('Remove', 'btn')];
  assert.equal(sameButton({ b: then[1], all: then }, now), now[2]);
  assert.equal(sameButton({ b: then[2], all: then }, now), now[3], 'the second Remove, not the first');
});

test('a button that cannot be told from another is not tapped', () => {
  const then = [btn('Remove', 'a'), btn('Remove', 'a')];
  assert.equal(sameButton({ b: then[1], all: then }, [btn('Remove', 'a')]), null, 'one line has gone');
  assert.equal(sameButton({ b: then[1], all: then }, []), null);
});

test('a button whose words changed with the number is found by its kind', () => {
  const then = [btn('Card $7,400', 'ihead'), btn('Loan', 'ihead')],
    now = [btn('Card $5,150', 'ihead'), btn('Loan', 'ihead')];
  assert.equal(sameButton({ b: then[0], all: then }, now), now[0]);
  const chip = [btn('A month', 'chip on'), btn('A week')];
  assert.equal(
    sameButton({ b: chip[0], all: chip }, [btn('Monthly'), btn('Weekly', 'chip on')])?.textContent,
    'Monthly'
  );
});

test('the same page keeps its place; a new page opens at its top; the way back from a question keeps it too', () => {
  const saved = { location: globalThis.location, scrollY: globalThis.scrollY, scrollTo: globalThis.scrollTo };
  const page = { loading: false, title: '' };
  const root = {
    querySelector: () => (page.loading ? {} : null),
    querySelectorAll: () => (page.title ? [{ textContent: page.title }] : []),
  };
  globalThis.document = { querySelector: () => null };
  globalThis.scrollTo = (_, y) => (globalThis.scrollY = y);
  // Draws a page, as mount() does, and says where it stands.
  const draw = (hash, title) => {
    globalThis.location = { hash };
    const settle = keepSpot(root);
    Object.assign(page, title === null ? { loading: true } : { loading: false, title });
    settle();
    return globalThis.scrollY;
  };
  try {
    globalThis.scrollY = 0;
    assert.equal(draw('#/joy', 'Joy per dollar'), 0);
    globalThis.scrollY = 512;
    assert.equal(draw('#/joy', 'Joy per dollar'), 512, 'a tap low on the page');
    assert.equal(draw('#/joy', null), 0, 'while it loads');
    assert.equal(draw('#/joy', 'Joy per dollar'), 512, 'and once it has');
    assert.equal(draw('#/joy', 'Another step'), 0, 'another title is another page');
    draw('#/profile', 'Your answers');
    globalThis.scrollY = 900;
    assert.equal(draw('#/q/rent', 'What is the rent?'), 0);
    assert.equal(draw('#/profile', 'Your answers'), 900, 'back from the question it opened');
    assert.equal(draw('#/plan', 'Today'), 0);
    assert.equal(draw('#/profile', 'Your answers'), 0, 'opened anew from another page');
  } finally {
    delete globalThis.document;
    for (const [k, v] of Object.entries(saved))
      if (v === undefined) delete globalThis[k];
      else globalThis[k] = v;
  }
});
