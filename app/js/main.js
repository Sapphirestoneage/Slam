// SPDX-License-Identifier: AGPL-3.0-only
// Starts the app and routes between screens by the address (#/plan, #/q/age, ...), so Back in the browser works too.
import * as store from './store.js?v=a0a48e74';
import { withDevice } from './math/actual.js?v=a0a48e74';
import * as auth from './auth.js?v=a0a48e74';
import { h, btn, toast, historyBar, WIDE } from './ui.js?v=a0a48e74';
import { steps } from './flow.js?v=a0a48e74';
import { start } from './screens/start.js?v=a0a48e74';
import { statements } from './screens/statements.js?v=a0a48e74';
import { later } from './screens/later.js?v=a0a48e74';
import { session } from './screens/session.js?v=a0a48e74';
import { exportScreen } from './screens/export.js?v=a0a48e74';
import { joyScreen } from './screens/joy.js?v=a0a48e74';
import { actual } from './screens/actual.js?v=a0a48e74';
import { skills } from './screens/skills.js?v=a0a48e74';
import { checkinScreen, sims } from './screens/recur.js?v=a0a48e74';
import { ratiosScreen, quiz, cards } from './screens/more.js?v=a0a48e74';
import { reveal } from './screens/reveal.js?v=a0a48e74';
import { ask } from './screens/ask.js?v=a0a48e74';
import { plan } from './screens/plan.js?v=a0a48e74';
import { pathScreen } from './screens/path.js?v=a0a48e74';
import { menu, signin, coach } from './screens/account.js?v=a0a48e74';

const root = document.getElementById('app');
// After "I did this": the line that asks for the new number, so the plan stays true.
const CATCH = {
  littlee: 'Nice. You moved money into savings. Update the balance so the plan can see it.',
  bige: 'Nice. Your cushion grew. Update the balance so the plan can see it.',
  heavy: 'Nice. You paid down debt. Update what is left so the dates move.',
  invest: 'Nice. Update how much goes to retirement each month.',
  freeup: 'Nice. Update your Fun and everything else number to what it is now.',
  any: 'Nice. Update this number so your plan stays true.',
};
let data = null,
  viewing = null;
const go = to => {
  if (location.hash !== `#/${to}`) location.hash = `#/${to}`;
  else render();
};

function render() {
  setTimeout(refreshBar);
  const [route, query] = location.hash.replace(/^#\/?/, '').split('?');
  const qs = new URLSearchParams(query || ''),
    from = qs.get('from');
  const p = store.get();
  if (
    /^(q\/|reveal|plan|path|signin|statements|checkin|sims|skills|ratios|later|actual|export|joy|quiz|cards)/.test(
      route
    )
  )
    auth.step(route.startsWith('q/') ? `q:${route.slice(2)}` : route);
  try {
    if (route.startsWith('q/'))
      return ask(
        root,
        data,
        decodeURIComponent(route.slice(2)),
        go,
        from,
        from === 'done' ? CATCH[qs.get('m')] || CATCH.any : null
      );
    if (route === 'reveal' && p.started) return reveal(root, go);
    if (route === 'menu') return menu(root, go);
    if (route === 'statements' && p.started) return statements(root, go, data);
    if (route === 'path' && p.revealed) return pathScreen(root, data, go);
    if (route === 'skills' && p.started) return skills(root, go);
    if (route === 'ratios' && p.revealed) return ratiosScreen(root, go);
    if (route === 'later' && p.revealed) return later(root, go);
    if (route === 'actual' && p.revealed) return actual(root, go);
    if (route === 'export' && p.revealed) return exportScreen(root, go, data);
    if (route === 'joy' && p.revealed) return joyScreen(root, go);
    if (route.startsWith('quiz') && p.revealed) return quiz(root, go, route.split('/')[1]);
    if (route === 'cards' && p.revealed) return cards(root, go);
    if (route === 'checkin' && p.revealed) return checkinScreen(root, go, data);
    if (route.startsWith('sims') && p.revealed) return sims(root, go, route.split('/')[1]);
    if (route === 'signin') return signin(root, go);
    if (route === 'coach') {
      leave();
      return coach(root, go, (r, to = 'plan') => {
        viewing = r;
        store.peek(r.data);
        go(to);
      });
    }
    if (route === 'session' && viewing && store.peeking()) return session(root, go, data, viewing);
    if (route === 'plan' && (p.started || store.peeking())) {
      plan(root, data, go);
      if (store.peeking())
        root.prepend(
          h(
            'div',
            { class: 'banner' },
            `Looking at ${viewing?.data?.email || 'a client'}'s plan (read only) `,
            btn('Back to my clients', () => go('coach'), 'ghost small')
          )
        );
      return;
    }
    leave();
    if (p.started && route !== 'start') return go('plan');
    return start(root, go, steps(p, data)[0].key);
  } catch (e) {
    console.error(e);
    root.replaceChildren(
      h(
        'main',
        { class: 'start' },
        h('h1', {}, 'Something broke on this screen.'),
        h('p', { class: 'muted' }, 'Your answers are safe.'),
        btn('Go to my plan', () => go('plan'))
      )
    );
  }
}

// After a change, update the undo and redo buttons without redrawing the screen.
function refreshBar() {
  historyBar(store);
}

function leave() {
  if (store.peeking()) {
    store.unpeek();
    viewing = null;
  }
}

async function boot() {
  store.load();
  store.onSaid(label => toast(label));
  store.onChange(refreshBar);
  store.onHistory(label => {
    render();
    toast(label);
  });
  addEventListener('keydown', e => {
    if (!(e.ctrlKey || e.metaKey) || e.target.matches?.('input, textarea')) return;
    const k = e.key.toLowerCase();
    if (k === 'z' && !e.shiftKey) {
      e.preventDefault();
      store.undo();
    } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
      e.preventDefault();
      store.redo();
    }
  });
  data = await (await fetch('data/questions.json?v=a0a48e74')).json();
  addEventListener('hashchange', render);
  // Crossing between phone and desk width redraws the screen, so each gets its own layout.
  matchMedia(WIDE).addEventListener('change', render);
  render();
  await auth.start();
  if (auth.A.user) {
    const mine = await auth.loadMine();
    const local = store.get();
    if (mine?.data?.at && (!local.at || mine.data.at > local.at)) {
      store.replace(withDevice(mine.data, store.get()));
      render();
    }
  }
  // Save to the account after each change; if it fails, say so once (the plan is still in this browser).
  let warned = false;
  store.useCloud(async p => {
    if ((await auth.saveMine(p, p.share !== false)) && !warned) {
      warned = true;
      toast('Couldn\u2019t save to your account just now. It\u2019s still here in this browser.');
    }
  });
}

// A newer version published while this page is open: offer a refresh instead of running old code.
const RUNNING = new URL(import.meta.url).searchParams.get('v');
async function checkVersion(onOpen = false) {
  try {
    const { v } = await (await fetch('version.json', { cache: 'no-store' })).json();
    // Just opened on an old copy: load the new one once, before anyone taps anything.
    if (onOpen && RUNNING && v && v !== RUNNING && sessionStorage.getItem('slam-reloaded') !== v) {
      sessionStorage.setItem('slam-reloaded', v);
      location.reload();
      return;
    }
    if (RUNNING && v && v !== RUNNING && !document.querySelector('.banner.update'))
      document.body.prepend(
        h(
          'div',
          { class: 'banner update' },
          'A new version is ready. ',
          btn('Refresh', () => location.reload(), 'primary small')
        )
      );
  } catch {
    /* offline: keep going */
  }
}
addEventListener('visibilitychange', () => {
  if (!document.hidden) checkVersion();
});
setInterval(checkVersion, 5 * 60 * 1000);

boot().then(() => checkVersion(true));
