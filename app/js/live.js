// SPDX-License-Identifier: AGPL-3.0-only
// On a live call (SLAM-LIVECALL-1): client mode, the bigger text for a shared screen, the save light, the queue of
// saves that wait for the connection, who else has the plan open, and the note after a new build. The page around
// every screen, not a screen: main.js starts it.
import { h, btn } from './ui.js?v=0479a4fe';
import * as auth from './auth.js?v=0479a4fe';

const MODE = 'slam_client_mode',
  WAITING = 'slam_save_waiting';
const keep = (k, v) => {
  try {
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* storage blocked (private mode): the setting lasts this visit */
  }
};
const read = k => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};

// ---- Client mode, and Present ----
// On: the coach's own parts are hidden (the client list, the admin rows, private notes), no toast or note pops up,
// and the text is a quarter bigger for a shared screen. Kept on this device until turned off.
let client = read(MODE) === 'on';
export const clientMode = () => client;
export function setClientMode(on) {
  client = !!on;
  keep(MODE, client ? 'on' : null);
  paint();
}
function paint() {
  const root = document.documentElement;
  root.classList.toggle('clientmode', client);
  root.classList.toggle('present', client);
  document.querySelector('.livepill')?.remove();
  if (client)
    document.body.prepend(
      h(
        'div',
        { class: 'livepill', role: 'status' },
        h('span', {}, 'Client mode on'),
        btn('Turn off', () => setClientMode(false), 'ghost small')
      )
    );
}

// The switch in the coach's header.
export const modeSwitch = () =>
  btn(
    client ? 'Client mode: on' : 'Client mode',
    () => setClientMode(!client),
    client ? 'primary small' : 'ghost small',
    {
      'aria-pressed': String(client),
      title: 'Hides your client list, admin links and notes, and makes the text bigger for screen sharing',
    }
  );

// ---- The save light ----
// Saving, Saved, or Offline (saved on this device). A save that fails waits in a queue and goes again when the
// connection is back, or every 20 seconds.
let light = null,
  lightTimer = null;
function show(state) {
  const words = {
    saving: 'Saving',
    saved: 'Saved',
    offline: 'Offline, saved on this device',
  }[state];
  light ??= h('div', { class: 'savestate', role: 'status', 'aria-live': 'polite' });
  if (!light.isConnected) document.body.append(light);
  light.textContent = words;
  light.dataset.state = state;
  clearTimeout(lightTimer);
  if (state === 'saved') lightTimer = setTimeout(() => light.classList.add('quiet'), 2500);
  else light.classList.remove('quiet');
}

// send: the save itself (gives an error message or null). latest: the plan as it is now. A failed save keeps the
// newest plan waiting (one plan, so the queue never sends an old copy after a newer one).
let waiting = null; // { send, latest, key }
export function saver(key, send, latest) {
  return async plan => {
    show('saving');
    let err = null;
    try {
      err = navigator.onLine === false ? 'offline' : await send(plan);
    } catch (e) {
      err = e?.message ?? 'failed';
    }
    if (err) {
      waiting = { send, latest, key };
      keep(WAITING, key);
      // A client's plan is not kept in this browser otherwise: keep a draft of it until a save goes through.
      if (key.startsWith('client:')) keep(`slam_draft_${key}`, JSON.stringify(plan));
      // A save turned away because the sign-in ran out: get a fresh one, then the queue sends it again.
      if (/jwt|token|auth/i.test(String(err))) auth.refresh();
      show('offline');
    } else {
      if (waiting?.key === key) waiting = null;
      keep(WAITING, null);
      if (key.startsWith('client:')) keep(`slam_draft_${key}`, null);
      show('saved');
    }
    return err;
  };
}
// The draft of a client's plan left by a save that did not go through, or null.
export function draftOf(owner) {
  try {
    return JSON.parse(read(`slam_draft_client:${owner}`) ?? 'null');
  } catch {
    return null;
  }
}
async function retry() {
  if (!waiting || navigator.onLine === false) return;
  const w = waiting;
  waiting = null;
  await saver(w.key, w.send, w.latest)(w.latest());
}

// ---- Who has the plan open, and changes as they happen ----
// One channel for each plan (Supabase Realtime): the change of a row arrives in about a second, and each browser on
// the plan says who it is. onRemote(row): a newer plan from the other side. Gives back a stop function.
let dot = null;
export function watch(owner, me, onRemote) {
  const sb = auth.A.sb;
  if (!sb?.channel || !owner) return () => {};
  const ch = sb.channel(`plan:${owner}`, { config: { presence: { key: me.id } } });
  ch.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'plans', filter: `owner=eq.${owner}` }, x =>
    onRemote(x.new)
  )
    .on('presence', { event: 'sync' }, () => people(ch.presenceState(), me.id))
    .subscribe(status => {
      if (status === 'SUBSCRIBED') ch.track({ name: me.name, role: me.role });
    });
  return () => {
    dot?.remove();
    sb.removeChannel(ch);
  };
}
// "Eli is viewing": the other people with this plan open, as a small dot and their names.
function people(state, mine) {
  const others = Object.entries(state)
    .filter(([id]) => id !== mine)
    .map(([, v]) => v[0]?.name)
    .filter(Boolean);
  dot?.remove();
  if (!others.length) return;
  dot = h(
    'div',
    { class: 'presence', role: 'status' },
    h('span', { class: 'dot' }),
    `${others.join(' and ')} ${others.length > 1 ? 'are' : 'is'} viewing`
  );
  document.body.append(dot);
}

// A field the other person just changed lights up for a moment (the screens mark a field with data-key).
export function flash(keys) {
  for (const k of keys)
    for (const el of document.querySelectorAll(`[data-key="${CSS.escape(k)}"]`)) {
      el.classList.remove('flash');
      void el.offsetWidth; // start the light again when the same field changes twice
      el.classList.add('flash');
      setTimeout(() => el.classList.remove('flash'), 2000);
    }
}

// ---- A new build ----
// The coach's list: when the app was published in the last 24 hours, a small note to try it before a call. The time
// is when the server last changed version.json.
export async function buildNote(now = Date.now()) {
  try {
    const r = await fetch('version.json', { cache: 'no-store' }),
      at = Date.parse(r.headers.get('last-modified') ?? '');
    if (!(now - at < 864e5)) return null;
    return h('div', { class: 'banner build' }, 'New build today, test before your call.');
  } catch {
    return null;
  }
}

// Start: paint the mode, and send any save that waits once the connection is back.
export function start() {
  paint();
  addEventListener('online', retry);
  addEventListener('offline', () => (waiting || light) && show('offline'));
  setInterval(retry, 20000);
}

// A newer version published while this page is open: offer a refresh instead of running old code.
const RUNNING = new URL(import.meta.url).searchParams.get('v');
export async function checkVersion(onOpen = false) {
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
