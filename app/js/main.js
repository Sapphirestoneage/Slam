// SPDX-License-Identifier: AGPL-3.0-only
// Starts the app and routes between screens by the address (#/plan, #/q/age, ...), so Back in the browser works too.
import * as store from './store.js';
import * as auth from './auth.js';
import { h, btn } from './ui.js';
import { steps } from './flow.js';
import { start } from './screens/start.js';
import { ask } from './screens/ask.js';
import { plan } from './screens/plan.js';
import { menu, signin, coach } from './screens/account.js';

const root = document.getElementById('app');
let data = null, viewing = null;
const go = to => { if (location.hash !== `#/${to}`) location.hash = `#/${to}`; else render(); };

function render() {
  const [route, query] = location.hash.replace(/^#\/?/, '').split('?');
  const from = new URLSearchParams(query || '').get('from');
  const p = store.get();
  try {
    if (route.startsWith('q/')) return ask(root, data, decodeURIComponent(route.slice(2)), go, from);
    if (route === 'menu') return menu(root, go);
    if (route === 'signin') return signin(root, go);
    if (route === 'coach') { leave(); return coach(root, go, r => { viewing = r; store.peek(r.data); go('plan'); }); }
    if (route === 'plan' && (p.started || store.peeking())) {
      plan(root, data, go, () => go('menu'));
      if (store.peeking()) root.prepend(h('div', { class: 'banner' }, `Looking at ${viewing?.data?.email || 'a client'}'s plan (read only) `, btn('Back to my clients', () => go('coach'), 'ghost small')));
      return;
    }
    leave();
    if (p.started && route !== 'start') return go('plan');
    return start(root, go, steps(p, data)[0].key);
  } catch (e) {
    console.error(e);
    root.replaceChildren(h('main', { class: 'start' }, h('h1', {}, 'Something broke on this screen.'), h('p', { class: 'muted' }, 'Your answers are safe.'), btn('Go to my plan', () => go('plan'))));
  }
}

function leave() { if (store.peeking()) { store.unpeek(); viewing = null; } }

async function boot() {
  store.load();
  data = await (await fetch('data/questions.json')).json();
  addEventListener('hashchange', render);
  render();
  await auth.start();
  if (auth.A.user) {
    const mine = await auth.loadMine();
    const local = store.get();
    if (mine?.data?.at && (!local.at || mine.data.at > local.at)) { store.replace(mine.data); render(); }
  }
  store.useCloud(p => auth.saveMine(p, p.share !== false));
}

boot();
