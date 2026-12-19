// SPDX-License-Identifier: AGPL-3.0-only
// The front door (ask.html): "What's your money question?" Each question opens the tool that answers it.
// The list lives in data/front-questions.json so Eli can change it without touching code.
import { h } from '../ui/dom.js';

const $ = id => document.getElementById(id);
const data = await fetch('data/front-questions.json').then(r => r.json());
const state = { tag: null, find: '' };

function draw() {
  const words = state.find.trim().toLowerCase();
  const shown = data.questions.filter(x => (!state.tag || x.tag === state.tag) && (!words || x.q.toLowerCase().includes(words)));
  $('list').replaceChildren(...shown.map(x => h('li', {}, h('a', { href: x.page }, x.q))));
  $('none').hidden = shown.length > 0;
  $('tags').replaceChildren(
    h('button.st-chip', { type: 'button', 'aria-pressed': state.tag ? 'false' : 'true', onClick: () => { state.tag = null; draw(); } }, 'All'),
    ...Object.entries(data.tags).map(([id, label]) => h('button.st-chip', { type: 'button', 'aria-pressed': state.tag === id ? 'true' : 'false', onClick: () => { state.tag = state.tag === id ? null : id; draw(); } }, label)));
}
$('find').addEventListener('input', e => { state.find = e.target.value; draw(); });
draw();
