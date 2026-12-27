// SPDX-License-Identifier: AGPL-3.0-only
// Starts the app and routes between screens by the address (#/plan, #/q/age, ...), so Back in the browser works too.
import * as store from './store.js?v=2290ca62';
import { tapsCount } from './still.js?v=2290ca62';
import { setGlossary } from './terms.js?v=2290ca62';
import { withDevice } from './math/actual.js?v=2290ca62';
import * as auth from './auth.js?v=2290ca62';
import { h, btn, toast, say, historyBar, WIDE, nav } from './ui.js?v=2290ca62';
import { arrived } from './places.js?v=2290ca62';
import { steps, nextOpen } from './flow.js?v=2290ca62';
import * as live from './live.js?v=2290ca62';

// Each screen is fetched the first time it is opened, so a first visit downloads Start and little else. Once the
// first screen is up, the rest are fetched in the background (warm, below), so no later tap has to wait.
const S = {
  start: () => import('./screens/start.js?v=2290ca62'),
  place: () => import('./screens/place.js?v=2290ca62'),
  call: () => import('./screens/call.js?v=2290ca62'),
  gather: () => import('./screens/gather.js?v=2290ca62'),
  docs: () => import('./screens/docs.js?v=2290ca62'),
  progress: () => import('./screens/progress.js?v=2290ca62'),
  daily: () => import('./screens/daily.js?v=2290ca62'),
  paycheck: () => import('./screens/paycheck.js?v=2290ca62'),
  taxview: () => import('./screens/taxview.js?v=2290ca62'),
  statements: () => import('./screens/statements.js?v=2290ca62'),
  later: () => import('./screens/later.js?v=2290ca62'),
  session: () => import('./screens/session.js?v=2290ca62'),
  export: () => import('./screens/export.js?v=2290ca62'),
  joy: () => import('./screens/joy.js?v=2290ca62'),
  values: () => import('./screens/values.js?v=2290ca62'),
  valuesplan: () => import('./screens/valuesplan.js?v=2290ca62'),
  actual: () => import('./screens/actual.js?v=2290ca62'),
  skills: () => import('./screens/skills.js?v=2290ca62'),
  recur: () => import('./screens/recur.js?v=2290ca62'),
  more: () => import('./screens/more.js?v=2290ca62'),
  part: () => import('./screens/part.js?v=2290ca62'),
  reveal: () => import('./screens/reveal.js?v=2290ca62'),
  ask: () => import('./screens/ask.js?v=2290ca62'),
  plan: () => import('./screens/plan.js?v=2290ca62'),
  path: () => import('./screens/path.js?v=2290ca62'),
  account: () => import('./screens/account.js?v=2290ca62'),
  profile: () => import('./screens/profile.js?v=2290ca62'),
  glossary: () => import('./screens/glossary.js?v=2290ca62'),
  sections: () => import('./screens/sections.js?v=2290ca62'),
  together: () => import('./screens/together.js?v=2290ca62'),
  invite: () => import('./screens/invite.js?v=2290ca62'),
  decks: () => import('./screens/decks.js?v=2290ca62'),
  editor: () => import('./screens/editor.js?v=2290ca62'),
  onepage: () => import('./screens/onepage.js?v=2290ca62'),
  livecall: () => import('./screens/livecall.js?v=2290ca62'),
  openbars: () => import('./screens/openbars.js?v=2290ca62'),
};
// The pages behind the tabs of the L (the screens are in screens/sections.js).
const SECTIONS = ['in', 'out', 'owe', 'have', 'life', 'charts', 'math', 'share', 'calc', 'tasks'];
// Screens whose file, address and drawing function share one name.
const HERE = ['call', 'gather', 'docs', 'progress', 'daily', 'paycheck', 'taxview', 'values', 'valuesplan'];
const root = document.getElementById('app');
// After "I did this": the line that asks for the new number, so the plan stays true.
const CATCH = {
  littlee: 'Nice. You moved money into savings. Update the balance so the plan can see it.',
  bige: 'Nice. Your emergency fund grew. Update the balance so the plan can see it.',
  heavy: 'Noted. Every spare dollar goes to this debt. Update what is left when it changes, so the dates move.',
  invest: 'Nice. Update how much goes to retirement each month.',
  freeup: 'Nice. Update your Fun and everything else number to what it is now.',
  any: 'Nice. Update this answer so your plan stays true.',
};
let data = null,
  viewing = null,
  callStart = null; // the client's plan as it was when the coach opened it: the recap says what changed since
// Who is looking, asked each time the menu is drawn. open: the person has started, so every stage is there to jump to.
nav.who = () => ({
  open: !!(store.get().started || store.get().revealed),
  coach: !!auth.A.coach && !live.clientMode(),
  admin: !!auth.A.admin && !live.clientMode(),
});
const go = to => {
  if (location.hash !== `#/${to}`) location.hash = `#/${to}`;
  else render();
};

// Which screen a route opens. Gives back the function that draws it, once its file is in.
async function screen(route, qs, p) {
  const from = qs.get('from'),
    part = route.split('/')[1],
    // Started: every stage opens, with or without the questions done. Today says what is still open.
    begun = !!(p.started || p.revealed);
  // Fetch one screen file (S), then hand back the call that draws from it.
  const open = async (file, draw) => {
    const m = await S[file]();
    return () => draw(m);
  };
  if (route.startsWith('q/')) {
    const note = from === 'done' ? CATCH[qs.get('m')] || CATCH.any : null;
    return open('ask', m =>
      m.ask(root, data, decodeURIComponent(route.slice(2)), go, from, note, qs.get('open'), qs.get('name'))
    );
  }
  if (route.startsWith('see/') && p.started) return open('part', m => m.partScreen(root, data, go, part));
  if (route === 'reveal' && p.started) return open('reveal', m => m.reveal(root, go));
  if (route === 'profile' || route === 'menu') return open('profile', m => m.profileScreen(root, data, go));
  if (route === 'statements' && p.started) return open('statements', m => m.statements(root, go, data));
  if (route === 'path' && begun) return open('path', m => m.pathScreen(root, data, go));
  if (route === 'skills' && p.started) return open('skills', m => m.skills(root, go));
  if (route === 'ratios' && begun) return open('more', m => m.ratiosScreen(root, go));
  if ((route === 'later' || route === 'markets') && begun) return open('later', m => m[route](root, go));
  if (route === 'actual' && begun) return open('actual', m => m.actual(root, go));
  if (route === 'export' && begun) return open('export', m => m.exportScreen(root, go, data));
  if (route === 'joy' && begun) return open('joy', m => m.joyScreen(root, go));
  if (route.startsWith('quiz') && begun) return open('more', m => m.quiz(root, go, part));
  if (route === 'cards' && begun) return open('more', m => m.cards(root, go));
  if (['money', 'results', 'try', 'me'].includes(route) && begun) return open('place', m => m.place(root, go, route));
  if (HERE.includes(route) && begun) return open(route, m => m[route](root, go, data));
  if (route === 'checkin' && begun) return open('recur', m => m.checkinScreen(root, go, data));
  if (route.startsWith('sims') && begun) return open('recur', m => m.sims(root, go, part));
  if (route.startsWith('deck/') && begun) return open('decks', m => m.deckScreen(root, go, data, part));
  if (SECTIONS.includes(route) && begun) return open('sections', m => m.section(root, go, route));
  if (route === 'glossary') return open('glossary', m => m.glossaryScreen(root, go, qs.get('at')));
  if (route === 'signin') return open('account', m => m.signin(root, go));
  if (route === 'settings') {
    await auth.start(); // opened by its address: the account comes first
    return open('account', m => m.settings(root, go));
  }
  if (route.startsWith('s/')) return open('together', m => m.sharedScreen(root, part));
  if (route === 'join' || route.startsWith('join/')) return open('invite', m => m.join(root, go, part));
  if (route === 'coach' || route === 'editor') await auth.start(); // opened by its address: the account comes first
  // Client mode hides the list of clients and the editor: only the plan on screen shows.
  if ((route === 'coach' || route === 'editor') && live.clientMode())
    return open('account', m => m.clientModeOn(root, go, () => live.setClientMode(false) || render()));
  if (route === 'whatif' && (begun || store.peeking())) return open('livecall', m => m.whatIfScreen(root, go));
  if (route === 'onepage' && (begun || store.peeking()))
    return open('onepage', m => m.onePageScreen(root, go, viewing?.data?.name ?? null));
  if (route === 'endcall' && viewing && store.peeking())
    return open('livecall', m => m.endCall(root, go, data, callStart, viewing?.data?.email));
  if (route === 'editor' && auth.A.admin) return open('editor', m => m.editor(root, go, data, loadEdits));
  if (route === 'coach')
    return open('account', m => {
      leave();
      m.coach(root, go, data, (r, to = 'plan') => {
        if (!r) return render();
        viewing = r;
        // What was left on this device by a save that did not reach the database comes back first.
        const draft = live.draftOf(r.owner);
        if (draft?.at && draft.at > (r.data?.at ?? '')) r.data = draft;
        callStart = structuredClone(r.data);
        // A file the coach started, or a plan shared with them: what the coach enters is saved to it (auth.saveFor)
        // and marked "Filled in for you" for the person. A save that fails waits and goes again (live.saver).
        store.peek(
          r.data,
          live.saver(`client:${r.owner}`, pl => auth.saveFor(r.owner, pl, r.start), store.get),
          'Your coach'
        );
        follow(r.owner);
        go(to);
      });
    });
  if (route === 'session' && viewing && store.peeking())
    return open('session', m => m.session(root, go, data, viewing));
  if (route === 'plan' && (p.started || store.peeking()))
    return open('plan', m => {
      m.plan(root, data, go);
      if (store.peeking())
        root.prepend(
          h(
            'div',
            { class: 'banner' },
            `${viewing?.start ? 'Filling in a file for' : 'In the plan of'} ${viewing?.data?.email || 'a client'}. `,
            h('span', { class: 'coachonly' }, 'What you enter asks them "Is this right?" '),
            h(
              'span',
              { class: 'row callbar' },
              live.modeSwitch(),
              btn('One-page plan', () => go('onepage'), 'ghost small'),
              btn('End call', () => go('endcall'), 'primary small'),
              btn('Back to my clients', () => go('coach'), 'ghost small coachonly')
            )
          )
        );
    });
  // No address, or one that names nothing: back to the questions while some are open, else Today.
  if (p.started && route !== 'start')
    return () => {
      leave();
      const n = p.revealed ? null : nextOpen(p, data);
      go(n ? `q/${n.key}` : 'plan');
    };
  return open('start', m => {
    leave();
    m.start(root, go, steps(p, data)[0].key);
  });
}

// Draw the screen the address names. A screen's file can take a moment the first time, so each call takes a number:
// when a newer call has started by the time the file is in, the older one steps aside.
const STEPS =
  /^(q\/|see\/|reveal|plan|path|signin|statements|checkin|sims|skills|ratios|later|actual|export|joy|quiz|cards)/;
let turn = 0;
async function render() {
  const mine = ++turn;
  setTimeout(refreshBar);
  const [route, query] = location.hash.replace(/^#\/?/, '').split('?');
  const qs = new URLSearchParams(query || '');
  if (route) arrived(route); // Back (places.js) returns to the screen this one was opened from
  const p = store.get();
  if (STEPS.test(route)) auth.step(route.startsWith('q/') ? `q:${route.slice(2)}` : route);
  let draw;
  try {
    draw = await screen(route, qs, p);
  } catch (e) {
    // The file did not arrive (the connection dropped). Nothing is lost: the answers are saved in this browser.
    console.error(e);
    if (mine !== turn) return;
    return root.replaceChildren(
      h(
        'main',
        { class: 'start' },
        h('h1', {}, 'This screen did not load.'),
        h('p', { class: 'muted' }, 'Your answers are safe. Check your connection, then try again.'),
        btn('Try again', () => location.reload())
      )
    );
  }
  if (mine !== turn) return;
  const broke = e => {
    console.error(e);
    if (mine !== turn) return;
    root.replaceChildren(
      h(
        'main',
        { class: 'start' },
        h('h1', {}, 'Something broke on this screen.'),
        h('p', { class: 'muted' }, 'Your answers are safe.'),
        btn('Go to my plan', () => go('plan'))
      )
    );
  };
  try {
    // Then the bar that names the lines with no amount, on any page that did not place it itself (openbars.js).
    Promise.resolve(draw())
      .then(() => S.openbars())
      .then(m => mine === turn && m.placeBlanks(root, go, route))
      .catch(broke);
  } catch (e) {
    broke(e);
  }
}
// Fetch every other screen while the person reads the first one. A file that fails here is asked for again when
// its screen is opened.
function warm() {
  const all = () => Object.values(S).forEach(load => load().catch(() => {}));
  if ('requestIdleCallback' in globalThis) requestIdleCallback(all, { timeout: 4000 });
  else setTimeout(all, 1500);
}

// After a change, update the undo and redo buttons without redrawing the screen.
const refreshBar = () => historyBar(store);

function leave() {
  if (store.peeking()) {
    store.unpeek();
    viewing = null;
    follow(auth.A.user ? (auth.A.plan ?? auth.A.user.id) : null);
  }
}

// Live together: follow one plan's row as it changes (Supabase Realtime), and say who else has it open. A newer
// plan from the other side is taken (the last change wins) and the fields it changed light up for a moment.
let unfollow = () => {};
function follow(owner) {
  unfollow();
  if (!owner || !auth.A.user) return;
  const me = {
    id: auth.A.user.id,
    name: auth.A.admin ? 'Eli' : auth.A.coach ? 'Your coach' : (auth.A.user.email ?? 'Your client').split('@')[0],
    role: auth.A.coach ? 'coach' : 'client',
  };
  unfollow = live.watch(owner, me, async row => {
    const p = store.get();
    if (!row?.data?.at || row.data.at <= (p.at ?? '')) return;
    if (viewing) viewing.seen = row.updated_at;
    else auth.A.seen = row.updated_at;
    const keys = (await import('./math/live.js?v=2290ca62')).changes(p, row.data).map(c => c.key);
    store.takeRemote(store.peeking() ? row.data : withDevice(row.data, p));
    await render();
    live.flash(keys);
  });
}

async function boot() {
  store.load();
  live.start();
  store.onSaid(label => say(store, label));
  store.onChange(refreshBar);
  store.onHistory(label => {
    render();
    say(store, label);
  });
  store.keys();
  data = await (await fetch('data/questions.json?v=2290ca62')).json();
  // The glossary rides along: a term in any text opens its meaning. The app still works if it does not load.
  setGlossary(
    await fetch('data/glossary.json?v=2290ca62')
      .then(r => r.json())
      .catch(() => null)
  );
  // Opened from a sign-in link in an email: the link is taken in before any screen reads the address.
  auth.takeLink();
  addEventListener('hashchange', render);
  tapsCount();
  // Crossing between phone and desk width redraws the screen, so each gets its own layout.
  matchMedia(WIDE).addEventListener('change', render);
  await render();
  warm();
  await auth.start();
  loadEdits();
  if (auth.cameByLink()) await (await import('./screens/account.js?v=2290ca62')).linkArrival(go);
  if (auth.A.user) {
    // A file link waits on this account (the email was confirmed, maybe on another device): finish taking the file.
    if (auth.A.user.user_metadata?.claim_token && !location.hash.startsWith('#/join')) go('join');
    store.setWho(auth.A.user.email.split('@')[0]);
    const mine = await auth.loadMine();
    const local = store.get();
    if (mine?.data?.at && (!local.at || mine.data.at > local.at)) {
      store.replace(withDevice(mine.data, store.get()));
      render();
    }
  }
  // Save to the account after each change. The light says Saving, Saved, or Offline (saved on this device); a save
  // that fails waits and goes again when the connection is back.
  const toAccount = live.saver('mine', p => auth.saveMine(p, p.share !== false), store.get);
  store.useCloud(async p => {
    if (!auth.A.user) return;
    await toAccount(p);
    // A share link that is on shows the plan as it is now: its copy is made again from what the person switched on.
    if (p.link?.on) auth.saveLink(p.link.token, (await mathOf()).shareView(p, p.link.show));
  });
  if (auth.A.user) follow(auth.A.plan ?? auth.A.user.id);
  setInterval(together, 2000);
}

// The questions with the admin's changes laid over the ones the app ships with (math/together.js). With no change,
// or no way to reach the database and no copy kept, the shipped questions stand.
let shipped = null;
const mathOf = () => import('./math/together.js?v=2290ca62');
async function loadEdits() {
  const list = await auth.edits();
  shipped ??= data;
  if (!list.length && data === shipped) return;
  data = (await mathOf()).applyEdits(shipped, list);
  render();
}

// Both people on the same file (ticket 25): while the page is in view, ask whether the plan changed on the other
// side, and take the change. The last change wins, and a note says who made it, so nothing is lost without a word.
let tick = 0,
  lastRemote = 0;
async function together() {
  if (!auth.A.user || document.hidden) return;
  const p = store.get(),
    theirs = store.peeking() ? viewing?.owner : null;
  // Fast while the other side is active (a change came in the last ten minutes); otherwise every twenty seconds.
  if (store.peeking() ? !theirs : tick++ % (Date.now() - lastRemote < 600000 ? 1 : 10)) return;
  const got = await auth.newer(theirs ?? undefined, theirs ? viewing.seen : undefined);
  if (theirs && got) viewing.seen = got.updated_at;
  if (!got?.data?.at || got.data.at <= (p.at ?? '')) return;
  lastRemote = Date.now();
  store.takeRemote(theirs ? got.data : withDevice(got.data, p));
  render();
  if (got.data.last?.by)
    toast(`${got.data.last.by} updated ${(got.data.last.what ?? 'the plan').replace(/^Changed: /, '')}`);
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
